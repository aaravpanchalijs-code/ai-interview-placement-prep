const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");


const SessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true },
    device: { type: String, default: "Unknown device" },
    ipAddress: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { _id: false },
);

const ActivitySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["login", "login_failed", "logout", "password_reset", "role_changed", "email_verified"], required: true },
    ipAddress: { type: String, default: "" },
    device: { type: String, default: "Unknown device" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  password: { type: String, required: true, minlength: 10, select: false },
  role: { type: String, enum: ["student", "mentor", "admin"], default: "student" },
  emailVerified: { type: Boolean, default: false },
  emailVerificationTokenHash: { type: String, select: false },
  emailVerificationExpiresAt: { type: Date, select: false },
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpiresAt: { type: Date, select: false },
  failedLoginAttempts: { type: Number, default: 0, select: false },
  lockUntil: { type: Date, select: false },
  lastLoginAt: { type: Date, default: null },
  sessions: { type: [SessionSchema], default: [], select: false },
  activity: { type: [ActivitySchema], default: [], select: false },
  resumeAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
  readinessHistory: [{ score: Number, category: String, createdAt: { type: Date, default: Date.now } }],
  challengeStats: {
    completed: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    lastCompletedAt: { type: Date, default: null },
    points: { type: Number, default: 0 },
  },
  createdAt: { type: Date, default: Date.now },
});

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};
module.exports = mongoose.model("User", userSchema);
