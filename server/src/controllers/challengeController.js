const Groq = require("groq-sdk");
const Challenge = require("../models/Challenge.js");
const ChallengeSubmission = require("../models/ChallengeSubmission.js");
const User = require("../models/User.js");

const CATEGORIES = ["Technical", "HR", "Aptitude", "Domain"];
const CHALLENGE_BANK = {
  Technical: [
    "A service receives a burst of 10,000 requests per second and starts timing out. Explain the first three things you would measure and how you would reduce the load safely.",
    "A React page re-renders a large list after every keystroke. Describe how you would diagnose the bottleneck and improve responsiveness.",
    "Design an API endpoint that creates a payment safely when clients may retry the request. Explain how you prevent duplicate charges.",
  ],
  HR: [
    "Tell us about a time you received difficult feedback. What did you change afterwards, and how did you know it helped?",
    "Describe a disagreement on a team project. How did you resolve it and keep the work moving?",
    "You are assigned a task with an unclear deadline and missing details. What would you do in your first hour?",
  ],
  Aptitude: [
    "A job has 4 independent stages with pass rates of 80%, 75%, 90%, and 60%. What is the probability a candidate passes all four stages? Show your reasoning.",
    "A team completes 3/5 of a project in 6 days at a constant rate. How many more days will it take to finish? Explain your calculation.",
    "A system processes 240 records in 8 minutes. At the same rate, how long will it take to process 1,050 records? Show the steps.",
  ],
  Domain: [
    "Choose one project from your portfolio. Explain the user problem, a technical trade-off you made, and what you would improve before production.",
    "A user reports that a feature works locally but fails after deployment. Walk through how you would isolate the cause and communicate progress.",
    "Explain how you would design a small feature so it remains accessible, secure, and easy to maintain as the user base grows.",
  ],
};

const todayKey = () => new Date().toISOString().slice(0, 10);
const getGroq = () => {
  if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY is not configured.");
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
};

const getDailyChallenges = async (_req, res) => {
  try {
    const dateKey = todayKey();
    const challenges = await Promise.all(CATEGORIES.map(async (category) => {
      const bank = CHALLENGE_BANK[category];
      const index = Math.abs([...dateKey].reduce((sum, char) => sum + char.charCodeAt(0), category.length)) % bank.length;
      try {
        return await Challenge.findOneAndUpdate(
          { dateKey, category },
          { $setOnInsert: { dateKey, category, prompt: bank[index], difficulty: category === "Aptitude" ? "Medium" : "Medium" } },
          { upsert: true, new: true, setDefaultsOnInsert: true },
        );
      } catch (err) {
        if (err.code !== 11000) throw err;
        return Challenge.findOne({ dateKey, category });
      }
    }));
    const submissions = await ChallengeSubmission.find({ userId: req.userId, challengeId: { $in: challenges.map((item) => item._id) } })
      .select("challengeId score feedback createdAt");
    const submittedById = new Map(submissions.map((item) => [String(item.challengeId), item]));
    const user = await User.findById(req.userId).select("challengeStats name");
    const completed = user?.challengeStats?.completed || 0;
    const points = user?.challengeStats?.points || 0;
    const badges = [];
    if (completed >= 1) badges.push({ id: "first-step", title: "First Step", description: "Completed your first challenge." });
    if (completed >= 5) badges.push({ id: "consistent", title: "Consistent", description: "Completed five interview challenges." });
    if ((user?.challengeStats?.bestStreak || 0) >= 3) badges.push({ id: "three-day-streak", title: "Three Day Streak", description: "Practised on three consecutive days." });
    if (points >= 500) badges.push({ id: "high-scorer", title: "High Scorer", description: "Earned 500 challenge points." });

    return res.json({
      date: dateKey,
      challenges: challenges.map((challenge) => ({
        id: challenge._id,
        category: challenge.category,
        domain: challenge.domain,
        difficulty: challenge.difficulty,
        prompt: challenge.prompt,
        submission: submittedById.get(String(challenge._id)) || null,
      })),
      stats: { completed, points, streak: user?.challengeStats?.streak || 0, bestStreak: user?.challengeStats?.bestStreak || 0, badges },
    });
  } catch (err) {
    console.error("Daily challenges error:", err.message);
    return res.status(500).json({ message: "Could not load today's challenges." });
  }
};

const submitChallenge = async (req, res) => {
  try {
    const answer = typeof req.body.answer === "string" ? req.body.answer.trim() : "";
    if (answer.length < 20 || answer.length > 5000) {
      return res.status(400).json({ message: "Write an answer between 20 and 5,000 characters." });
    }
    const challenge = await Challenge.findOne({ _id: req.params.challengeId, dateKey: todayKey() });
    if (!challenge) return res.status(404).json({ message: "This challenge is no longer available." });
    const existing = await ChallengeSubmission.findOne({ challengeId: challenge._id, userId: req.userId });
    if (existing) return res.status(409).json({ message: "You have already submitted this challenge.", submission: existing });

    const result = await getGroq().chat.completions.create({
      model: "llama-3.3-70b-versatile",
      temperature: 0.2,
      max_tokens: 350,
      messages: [{
        role: "user",
        content: `Evaluate this ${challenge.category} interview challenge fairly. Return only JSON with keys score (integer 0-100), feedback (two concise constructive sentences), and strengths (array of up to 2 short strings).\n\nChallenge: ${challenge.prompt}\n\nCandidate answer: ${answer}`,
      }],
    });
    const raw = result.choices[0]?.message?.content || "";
    const jsonText = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!jsonText) return res.status(502).json({ message: "The evaluator returned an unreadable result. Please try again." });
    const evaluation = JSON.parse(jsonText);
    const score = Math.max(0, Math.min(100, Math.round(Number(evaluation.score))));
    if (!Number.isFinite(score)) return res.status(502).json({ message: "The evaluator returned an invalid score. Please try again." });

    const submission = await ChallengeSubmission.create({
      challengeId: challenge._id,
      userId: req.userId,
      answer,
      score,
      feedback: String(evaluation.feedback || "Review the prompt and add more supporting detail."),
    });

    const user = await User.findById(req.userId);
    if (user) {
      const stats = user.challengeStats || {};
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const lastDay = stats.lastCompletedAt ? new Date(stats.lastCompletedAt).toISOString().slice(0, 10) : "";
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      if (lastDay !== today) stats.streak = lastDay === yesterday ? (stats.streak || 0) + 1 : 1;
      stats.completed = (stats.completed || 0) + 1;
      stats.points = (stats.points || 0) + score;
      stats.bestStreak = Math.max(stats.bestStreak || 0, stats.streak || 0);
      stats.lastCompletedAt = now;
      user.challengeStats = stats;
      await user.save();
    }
    return res.status(201).json({ submission: { id: submission._id, score, feedback: submission.feedback, strengths: evaluation.strengths || [] } });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "You have already submitted this challenge." });
    console.error("Challenge submission error:", err.message);
    return res.status(500).json({ message: "Could not evaluate your answer." });
  }
};

const getLeaderboard = async (req, res) => {
  try {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const submissions = await ChallengeSubmission.aggregate([
      { $match: req.query.period === "all" ? {} : { createdAt: { $gte: weekAgo } } },
      { $group: { _id: "$userId", points: { $sum: "$score" }, completed: { $sum: 1 }, averageScore: { $avg: "$score" } } },
      { $sort: { points: -1, averageScore: -1, completed: -1 } },
      { $limit: 50 },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $project: { name: "$user.name", role: "$user.role", points: 1, completed: 1, averageScore: { $round: ["$averageScore", 0] } } },
    ]);
    return res.json({ period: req.query.period === "all" ? "all" : "weekly", leaderboard: submissions.map((item, index) => ({ rank: index + 1, ...item })) });
  } catch (err) {
    console.error("Challenge leaderboard error:", err.message);
    return res.status(500).json({ message: "Could not load the leaderboard." });
  }
};

const getMyChallengeHistory = async (req, res) => {
  try {
    const submissions = await ChallengeSubmission.find({ userId: req.userId })
      .populate("challengeId", "category difficulty prompt dateKey")
      .select("challengeId score feedback createdAt")
      .sort({ createdAt: -1 })
      .limit(50);
    return res.json({ submissions });
  } catch (err) {
    console.error("Challenge history error:", err.message);
    return res.status(500).json({ message: "Could not load challenge history." });
  }
};

module.exports = { getDailyChallenges, submitChallenge, getLeaderboard, getMyChallengeHistory };
