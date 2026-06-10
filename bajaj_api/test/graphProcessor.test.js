const assert = require("node:assert/strict");
const test = require("node:test");

const { processGraph } = require("../lib/graphProcessor");

const USER_INFO = {
  user_id: "arunabhamukhopadhyay_10062026",
  email_id: "arunabha.mukhopadhyay.btech2023@gmail.com",
  enrollment_number: "230301632",
};

test("processes trees, cycles, invalid entries, and duplicates", () => {
  const result = processGraph(
    ["A->B", "A->C", "B->D", "X->Y", "Y->Z", "Z->X", "hello", "G->H", "G->H", "A->A"],
    USER_INFO
  );

  assert.equal(result.user_id, USER_INFO.user_id);
  assert.deepEqual(result.invalid_entries, ["hello", "A->A"]);
  assert.deepEqual(result.duplicate_edges, ["G->H"]);
  assert.equal(result.summary.total_trees, 2);
  assert.equal(result.summary.total_cycles, 1);
  assert.equal(result.summary.largest_tree_root, "A");

  const treeA = result.hierarchies.find((h) => h.root === "A");
  assert.deepEqual(treeA, {
    root: "A",
    tree: { A: { B: { D: {} }, C: {} } },
    depth: 3,
  });

  const cycleX = result.hierarchies.find((h) => h.root === "X");
  assert.deepEqual(cycleX, {
    root: "X",
    tree: {},
    has_cycle: true,
  });
});

test("keeps the first parent when a child has multiple parents", () => {
  const result = processGraph(["A->C", "B->C", "B->D"], USER_INFO);

  assert.deepEqual(result.hierarchies, [
    {
      root: "A",
      tree: { A: { C: {} } },
      depth: 2,
    },
    {
      root: "B",
      tree: { B: { D: {} } },
      depth: 2,
    },
  ]);
});
