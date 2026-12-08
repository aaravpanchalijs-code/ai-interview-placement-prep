const { evaluateReadiness } = require("../services/readiness.js");

const getReadiness = async (req, res) => {
  try {
    const readiness = await evaluateReadiness(req.userId);
    if (!readiness) return res.status(404).json({ message: "User not found." });
    return res.json({ readiness });
  } catch (err) {
    console.error("Placement readiness error:", err.message);
    return res.status(500).json({ message: "Could not calculate placement readiness." });
  }
};

module.exports = { getReadiness };
