const mongoose = require("mongoose");

const ChallengeSchema = new mongoose.Schema({
  dateKey: { type: String, required: true },
  category: { type: String, enum: ["Technical", "HR", "Aptitude", "Domain"], required: true },
  domain: { type: String, default: "General" },
  difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], default: "Medium" },
  prompt: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

ChallengeSchema.index({ dateKey: 1, category: 1 }, { unique: true });

module.exports = mongoose.model("Challenge", ChallengeSchema);
