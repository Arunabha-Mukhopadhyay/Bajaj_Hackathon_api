// lib/graphProcessor.js
// ─────────────────────────────────────────────
// All graph processing logic for /api/graph
// ─────────────────────────────────────────────

/**
 * Validates and parses edges from raw string array.
 * Returns { validEdges, invalidEntries, duplicateEdges }
 */
function parseEdges(rawEdges) {
  // Regex: exactly one uppercase letter -> exactly one uppercase letter
  const VALID_EDGE = /^([A-Z])->([A-Z])$/;

  const seen = new Set();
  const validEdges = [];      // [ [parent, child], ... ]  (first occurrence only)
  const invalidEntries = [];
  const duplicateEdges = [];
  const duplicateSeen = new Set(); // to avoid pushing duplicates more than once

  for (const raw of rawEdges) {
    if (typeof raw !== "string") {
      invalidEntries.push(String(raw));
      continue;
    }

    const trimmed = raw.trim();

    if (!VALID_EDGE.test(trimmed)) {
      invalidEntries.push(raw); // push original (untrimmed) per spec
      continue;
    }

    const [, parent, child] = trimmed.match(VALID_EDGE);

    // Self-loop check (A->A) — already caught by regex since both must be single letters
    // but the spec lists "A->A" as invalid, so let's be explicit
    if (parent === child) {
      invalidEntries.push(raw);
      continue;
    }

    const key = `${parent}->${child}`;

    if (seen.has(key)) {
      if (!duplicateSeen.has(key)) {
        duplicateEdges.push(trimmed);
        duplicateSeen.add(key);
      }
      continue;
    }

    seen.add(key);
    validEdges.push([parent, child]);
  }

  return { validEdges, invalidEntries, duplicateEdges };
}

/**
 * Builds an adjacency map and determines ownership (parent->child).
 * Handles diamond/multi-parent: first-encountered parent wins.
 * Returns { adj, parentOf }
 */
function buildAdjacency(validEdges) {
  const adj = {};       // node -> [children]
  const parentOf = {};  // child -> parent  (first seen wins)

  for (const [parent, child] of validEdges) {
    if (!adj[parent]) adj[parent] = [];
    if (!adj[child]) adj[child] = [];

    // Diamond: if child already has a parent, discard this edge silently
    if (parentOf[child] !== undefined) continue;

    adj[parent].push(child);
    parentOf[child] = parent;
  }

  return { adj, parentOf };
}

/**
 * Finds all connected components using Union-Find.
 * Returns an array of Sets, each holding the nodes in one component.
 */
function findComponents(adj) {
  const parent = {};

  function find(x) {
    if (parent[x] === undefined) parent[x] = x;
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  }

  function union(a, b) {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  }

  const allNodes = Object.keys(adj);
  for (const node of allNodes) {
    find(node); // ensure initialized
    for (const child of adj[node]) {
      union(node, child);
    }
  }

  const groups = {};
  for (const node of allNodes) {
    const root = find(node);
    if (!groups[root]) groups[root] = new Set();
    groups[root].add(node);
  }

  return Object.values(groups);
}

/**
 * Detects if a cycle exists within a component using DFS.
 */
function hasCycle(nodes, adj) {
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = {};
  for (const n of nodes) color[n] = WHITE;

  function dfs(u) {
    color[u] = GRAY;
    for (const v of (adj[u] || [])) {
      if (!nodes.has(v)) continue;
      if (color[v] === GRAY) return true;
      if (color[v] === WHITE && dfs(v)) return true;
    }
    color[u] = BLACK;
    return false;
  }

  for (const n of nodes) {
    if (color[n] === WHITE) {
      if (dfs(n)) return true;
    }
  }
  return false;
}

/**
 * Builds a nested tree object starting from `root`.
 */
function buildTree(root, adj, visited = new Set()) {
  visited.add(root);
  const children = {};
  for (const child of (adj[root] || [])) {
    if (!visited.has(child)) {
      children[child] = buildTree(child, adj, visited);
    }
  }
  return children;
}

/**
 * Calculates depth: number of nodes on the longest root-to-leaf path.
 */
function calcDepth(root, adj, visited = new Set()) {
  visited.add(root);
  let maxChildDepth = 0;
  for (const child of (adj[root] || [])) {
    if (!visited.has(child)) {
      const d = calcDepth(child, adj, new Set(visited));
      if (d > maxChildDepth) maxChildDepth = d;
    }
  }
  return 1 + maxChildDepth;
}

/**
 * Main processing function.
 */
function processGraph(rawEdges, userInfo) {
  const { validEdges, invalidEntries, duplicateEdges } = parseEdges(rawEdges);
  const { adj, parentOf } = buildAdjacency(validEdges);

  const components = findComponents(adj);

  const hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let largestDepth = -1;
  let largestRoot = null;

  for (const nodes of components) {
    const cyclic = hasCycle(nodes, adj);

    // Determine root: node in component that is never someone's child
    const roots = [...nodes].filter((n) => parentOf[n] === undefined);

    let rootNode;
    if (roots.length === 0) {
      // Pure cycle — lex smallest node
      rootNode = [...nodes].sort()[0];
    } else {
      // There could be multiple "roots" (disconnected trees merged in one component shouldn't
      // happen, but pick lex smallest just in case)
      rootNode = roots.sort()[0];
    }

    if (cyclic) {
      totalCycles++;
      hierarchies.push({
        root: rootNode,
        tree: {},
        has_cycle: true,
      });
    } else {
      totalTrees++;
      const tree = { [rootNode]: buildTree(rootNode, adj) };
      const depth = calcDepth(rootNode, adj);

      hierarchies.push({ root: rootNode, tree, depth });

      if (
        depth > largestDepth ||
        (depth === largestDepth && rootNode < largestRoot)
      ) {
        largestDepth = depth;
        largestRoot = rootNode;
      }
    }
  }

  // Sort hierarchies: non-cyclic by root lex, then cyclic — but spec example shows them in
  // natural insertion order. Let's sort by root lex for determinism.
  hierarchies.sort((a, b) => a.root.localeCompare(b.root));

  const summary = {
    total_trees: totalTrees,
    total_cycles: totalCycles,
    largest_tree_root: largestRoot || "",
  };

  return {
    user_id: userInfo.user_id,
    email_id: userInfo.email_id,
    enrollment_number: userInfo.enrollment_number,
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary,
  };
}

module.exports = { processGraph };