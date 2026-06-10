# SIT Full Stack Engineering Challenge — Round 1

A Next.js app that provides:

- **POST `/api/graph`** — REST API that processes hierarchical graph edges and returns structured insights.
- **Frontend** — A single-page UI to interact with the API visually.

---

## Quick Start

```bash
npm install
npm run dev
# Open http://localhost:3000
```

---

## Before Submitting

1. Open `pages/api/graph.js`
2. Replace `USER_INFO` with your actual credentials:
   ```js
   const USER_INFO = {
     user_id: "yourname_ddmmyyyy",      // e.g. arunkumar_15052003
     email_id: "you@university.edu",
     enrollment_number: "21BCEXXXXX",
   };
   ```

---

## Project Structure

```
sit-graph-challenge/
├── lib/
│   └── graphProcessor.js     # All graph logic (parsing, cycle detection, tree building)
├── pages/
│   ├── _app.jsx              # Global style loader
│   ├── index.jsx             # Frontend SPA
│   └── api/
│       └── graph.js          # POST /api/graph handler
├── components/
│   ├── TreeView.jsx          # Recursive collapsible tree component
│   └── TreeView.module.css
├── styles/
│   ├── globals.css
│   └── Home.module.css
├── next.config.js            # CORS headers configured here
└── package.json
```

---

## API Reference

### `POST /api/graph`

**Request:**
```json
{
  "edges": ["A->B", "A->C", "B->D", "X->Y", "Y->Z", "Z->X", "hello"]
}
```

**Response:**
```json
{
  "user_id": "ArunabhaMukhopadhyay_10062026",
  "email_id": "arunabha.mukhopadhyay.btech2023@gmail.com",
  "enrollment_number": "230301632",
  "hierarchies": [
    { "root": "A", "tree": { "A": { "B": {}, "C": {} } }, "depth": 2 },
    { "root": "X", "tree": {}, "has_cycle": true }
  ],
  "invalid_entries": ["hello"],
  "duplicate_edges": [],
  "summary": {
    "total_trees": 1,
    "total_cycles": 1,
    "largest_tree_root": "A"
  }
}
```

---

## Deploying to Vercel

```bash
npm i -g vercel
vercel
```

Or push to GitHub and import the repo at [vercel.com/new](https://vercel.com/new).  
No extra configuration needed — Vercel auto-detects Next.js.

---

## Processing Rules Summary

| Rule | Behaviour |
|---|---|
| Valid edge | `X->Y` — single uppercase letters only |
| Self-loop `A->A` | Invalid entry |
| Duplicate edges | First occurrence used; rest → `duplicate_edges` |
| Multi-parent (diamond) | First-encountered parent wins; later edges silently discarded |
| Cycle detection | DFS; cyclic groups get `has_cycle: true`, `tree: {}`, no `depth` |
| Pure cycle root | Lexicographically smallest node in the group |
| Depth | Node count on longest root-to-leaf path |
| Largest tree tiebreaker | Lexicographically smaller root wins |