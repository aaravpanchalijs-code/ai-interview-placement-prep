const express = require("express");
const cors = require("cors");
require("dotenv").config();
const connectDB = require("./config/db.js");
const authRoutes = require("./routes/auth.js");
const interviewRoutes = require("./routes/interview.js");
const resumeRoutes = require("./routes/resume.js");
const readinessRoutes = require("./routes/readiness.js");
const challengeRoutes = require("./routes/challenges.js");
const adminRoutes = require("./routes/admin.js");
const mentorRoutes = require("./routes/mentor.js");

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS."));
  },
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/api/auth", authRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/resume", resumeRoutes);
app.use("/api/readiness", readinessRoutes);
app.use("/api/challenges", challengeRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/mentor", mentorRoutes);
const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
  res.json({ name: "MockInterview API", status: "online" });
});
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error("Request error:", err.message);
  const status = err.status || err.statusCode || 500;
  return res.status(status).json({ message: status >= 500 ? "Internal server error." : err.message });
});
const start = async () => {
  await connectDB();
  app.listen(PORT, () => console.log(`MockInterview API listening on port ${PORT}`));
};

start().catch((err) => {
  console.error("API startup failed:", err.message);
  process.exit(1);
});
