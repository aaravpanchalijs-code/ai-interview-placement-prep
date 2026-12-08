const express = require("express");
const {
  getDailyChallenges,
  submitChallenge,
  getLeaderboard,
  getMyChallengeHistory,
} = require("../controllers/challengeController.js");
const { protect } = require("../middleware/auth.js");

const router = express.Router();
router.get("/leaderboard", protect, getLeaderboard);
router.get("/history", protect, getMyChallengeHistory);
router.get("/", protect, getDailyChallenges);
router.post("/:challengeId/submit", protect, submitChallenge);

module.exports = router;
