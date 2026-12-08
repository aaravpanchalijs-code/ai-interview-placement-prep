const mongoose = require("mongoose");

const ChallengeSubmissionSchema = new mongoose.Schema({
  challengeId: { type: mongoose.Schema.Types.ObjectId, ref: "Challenge", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  answer: { type: String, required: true, maxlength: 5000 },
  score: { type: Number, min: 0, max: 100, required: true },
  feedback: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

ChallengeSubmissionSchema.index({ challengeId: 1, userId: 1 }, { unique: true });
ChallengeSubmissionSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ChallengeSubmission", ChallengeSubmissionSchema);
