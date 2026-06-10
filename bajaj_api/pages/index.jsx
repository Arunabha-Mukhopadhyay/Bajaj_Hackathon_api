// pages/index.jsx
import { useState } from "react";
import Head from "next/head";
import TreeView from "../components/TreeView";
import styles from "../styles/Home.module.css";

const PLACEHOLDER = `A->B, A->C, B->D, C->E, E->F
X->Y, Y->Z, Z->X
P->Q, Q->R
G->H, G->H, G->I
hello, 1->2, A->`;

function parseInput(raw) {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function SummaryCard({ summary }) {
  return (
    <div className={styles.summaryGrid}>
      <div className={styles.stat}>
        <span className={styles.statVal}>{summary.total_trees}</span>
        <span className={styles.statLabel}>Trees</span>
      </div>
      <div className={styles.stat}>
        <span className={styles.statVal}>{summary.total_cycles}</span>
        <span className={styles.statLabel}>Cycles</span>
      </div>
      <div className={`${styles.stat} ${styles.statAccent}`}>
        <span className={styles.statVal}>{summary.largest_tree_root || "—"}</span>
        <span className={styles.statLabel}>Deepest Root</span>
      </div>
    </div>
  );
}

function HierarchyCard({ h, index }) {
  const [showRaw, setShowRaw] = useState(false);
  return (
    <div className={`${styles.card} ${h.has_cycle ? styles.cycleCard : ""}`}>
      <div className={styles.cardHeader}>
        <div className={styles.cardTitle}>
          <span className={styles.cardIndex}>#{index + 1}</span>
          <span className={styles.cardRoot}>Root: {h.root}</span>
        </div>
        <div className={styles.cardMeta}>
          {h.has_cycle ? (
            <span className={styles.badgeCycle}>⚠ cycle</span>
          ) : (
            <span className={styles.badgeDepth}>depth {h.depth}</span>
          )}
          {!h.has_cycle && (
            <button
              className={styles.toggleBtn}
              onClick={() => setShowRaw((v) => !v)}
            >
              {showRaw ? "tree view" : "raw JSON"}
            </button>
          )}
        </div>
      </div>

      {h.has_cycle ? (
        <p className={styles.cycleMsg}>
          Cycle detected — no tree structure available.
        </p>
      ) : showRaw ? (
        <pre className={styles.rawJson}>{JSON.stringify(h.tree, null, 2)}</pre>
      ) : (
        <TreeView root={h.root} tree={h.tree} />
      )}
    </div>
  );
}

function TagList({ items, variant, label }) {
  if (!items || items.length === 0) return null;
  return (
    <div className={styles.tagSection}>
      <span className={styles.tagLabel}>{label}</span>
      <div className={styles.tagList}>
        {items.map((item, i) => (
          <code key={i} className={`${styles.tag} ${styles[variant]}`}>
            {item}
          </code>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const [input, setInput] = useState(PLACEHOLDER);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function handleSubmit() {
    setLoading(true);
    setError(null);
    setResult(null);

    const edges = parseInput(input);

    try {
      const res = await fetch("/api/graph", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ edges }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Server error: ${res.status}`);
      } else {
        setResult(data);
      }
    } catch (e) {
      setError("Network error — could not reach the API. Is the server running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Head>
        <title>Graph API — SIT Challenge</title>
        <meta name="description" content="SIT Full Stack Engineering Challenge" />
      </Head>

      <div className={styles.layout}>
        {/* ── Sidebar ── */}
        <aside className={styles.sidebar}>
          <div className={styles.brand}>
            <span className={styles.brandIcon}>⬡</span>
            <span className={styles.brandText}>GraphAPI</span>
          </div>

          <p className={styles.sidebarDesc}>
            Enter edges (one per line or comma-separated). Each edge must be
            in the format <code>X-&gt;Y</code> where X and Y are single
            uppercase letters.
          </p>

          <textarea
            className={styles.textarea}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            rows={14}
            placeholder="A->B, B->C ..."
          />

          <button
            className={styles.submitBtn}
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className={styles.spinner} /> Processing…
              </>
            ) : (
              <>
                <span>▶</span> Run Graph
              </>
            )}
          </button>

          <div className={styles.hint}>
            <strong>/api/graph</strong> · POST · application/json
          </div>
        </aside>

        {/* ── Main panel ── */}
        <main className={styles.main}>
          {!result && !error && !loading && (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>⬡</span>
              <p>Enter edges on the left and click <strong>Run Graph</strong> to visualise your hierarchy.</p>
            </div>
          )}

          {error && (
            <div className={styles.errorBox}>
              <strong>Error</strong>
              <p>{error}</p>
            </div>
          )}

          {result && (
            <div className={styles.results}>
              {/* Identity */}
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>Identity</h2>
                <div className={styles.identityRow}>
                  <span className={styles.identityKey}>user_id</span>
                  <code className={styles.identityVal}>{result.user_id}</code>
                </div>
                <div className={styles.identityRow}>
                  <span className={styles.identityKey}>email</span>
                  <code className={styles.identityVal}>{result.email_id}</code>
                </div>
                <div className={styles.identityRow}>
                  <span className={styles.identityKey}>enrollment</span>
                  <code className={styles.identityVal}>{result.enrollment_number}</code>
                </div>
              </section>

              {/* Summary */}
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>Summary</h2>
                <SummaryCard summary={result.summary} />
              </section>

              {/* Hierarchies */}
              {result.hierarchies.length > 0 && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>
                    Hierarchies
                    <span className={styles.count}>{result.hierarchies.length}</span>
                  </h2>
                  <div className={styles.cardGrid}>
                    {result.hierarchies.map((h, i) => (
                      <HierarchyCard key={h.root} h={h} index={i} />
                    ))}
                  </div>
                </section>
              )}

              {/* Invalid + Duplicates */}
              {(result.invalid_entries.length > 0 || result.duplicate_edges.length > 0) && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>Discarded Entries</h2>
                  <TagList items={result.invalid_entries} variant="tagInvalid" label="Invalid" />
                  <TagList items={result.duplicate_edges} variant="tagDupe" label="Duplicate" />
                </section>
              )}

              {/* Raw JSON toggle */}
              <section className={styles.section}>
                <details className={styles.rawDetails}>
                  <summary className={styles.rawSummary}>View raw JSON response</summary>
                  <pre className={styles.rawJson}>{JSON.stringify(result, null, 2)}</pre>
                </details>
              </section>
            </div>
          )}
        </main>
      </div>
    </>
  );
}