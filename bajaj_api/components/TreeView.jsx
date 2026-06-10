// components/TreeView.jsx
import { useState } from "react";
import styles from "./TreeView.module.css";

function TreeNode({ label, children, depth = 0 }) {
  const [open, setOpen] = useState(true);
  const hasChildren = children && Object.keys(children).length > 0;

  return (
    <div className={styles.node} style={{ "--depth": depth }}>
      <div
        className={`${styles.label} ${hasChildren ? styles.clickable : ""}`}
        onClick={() => hasChildren && setOpen((o) => !o)}
      >
        {hasChildren && (
          <span className={styles.caret}>{open ? "▾" : "▸"}</span>
        )}
        {!hasChildren && <span className={styles.leaf}>◉</span>}
        <span className={styles.nodeName}>{label}</span>
        {depth === 0 && <span className={styles.rootBadge}>root</span>}
      </div>
      {hasChildren && open && (
        <div className={styles.children}>
          {Object.entries(children).map(([k, v]) => (
            <TreeNode key={k} label={k} children={v} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function TreeView({ root, tree }) {
  // tree is { "A": { "B": {}, ... } }
  const rootChildren = tree[root] || {};
  return (
    <div className={styles.wrapper}>
      <TreeNode label={root} children={rootChildren} depth={0} />
    </div>
  );
}