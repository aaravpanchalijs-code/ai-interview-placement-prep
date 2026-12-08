const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({
  role: { type: String, enum: ["ai", "user"], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

const InterviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  domain: { type: String, required: true },
  mode: { type: String, enum: ["standard", "company"], default: "standard" },
  company: { type: String, default: "" },
  targetRole: { type: String, default: "" },
  currentDifficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
  maxQuestions: { type: Number, default: 5 },
  questions: [{
    question: { type: String, required: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
    topic: { type: String, default: "" },
    answer: { type: String, default: "" },
    feedback: { type: String, default: "" },
    score: { type: Number, default: null },
    skipped: { type: Boolean, default: false },
    askedAt: { type: Date, default: Date.now },
    answeredAt: { type: Date, default: null },
  }],
  score: { type: Number, default: 0 },
  report: { type: mongoose.Schema.Types.Mixed, default: null },
  duration: { type: Number, default: 0 }, // minutes
  questionsAnswered: { type: Number, default: 0 },
  messages: [MessageSchema],
  feedback: { type: String, default: "" },
  isComplete: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Interview", InterviewSchema);
