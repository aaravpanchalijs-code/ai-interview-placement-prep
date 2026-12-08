const Interview = require("../models/Interview.js");

const listStudentPerformance = async (req, res) => {
  try {
    const interviews = await Interview.find({ isComplete: true })
      .populate("userId", "name email")
      .select("domain company mode score duration questionsAnswered report createdAt userId")
      .sort({ createdAt: -1 })
      .limit(200);
    return res.json({ interviews });
  } catch (err) {
    console.error("Mentor performance list error:", err.message);
    return res.status(500).json({ message: "Could not load student performance." });
  }
};

module.exports = { listStudentPerformance };
