// pages/api/graph.js
const { processGraph } = require("../../lib/graphProcessor");

// ── YOUR CREDENTIALS ──────────────────────────────────────────
// Replace these three values with your actual details before submitting.
const USER_INFO = {
  user_id: "arunabhamukhopadhyay_10062026",
  email_id: "arunabha.mukhopadhyay.btech2023@gmail.com",
  enrollment_number: "230301632",
};
// ─────────────────────────────────────────────────────────────

function handler(req, res) {
  // Handle preflight CORS
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed. Use POST." });
  }

  const { edges } = req.body || {};

  if (!Array.isArray(edges)) {
    return res
      .status(400)
      .json({ error: 'Invalid request body. Expected { "edges": [...] }' });
  }

  try {
    const result = processGraph(edges, USER_INFO);
    return res.status(200).json(result);
  } catch (err) {
    console.error("Graph processing error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
}

module.exports = handler;
module.exports.default = handler;
