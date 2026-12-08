const Interview = require("../models/Interview.js");
const User = require("../models/User.js");

const evaluateReadiness = async (userId, { saveSnapshot = true } = {}) => {
  const [user, interviews] = await Promise.all([
    User.findById(userId),
    Interview.find({ userId, isComplete: true }).select("domain score report createdAt"),
  ]);

  if (!user) return null;

  const resume = user.resumeAnalysis || null;
  const skills = Array.isArray(resume?.skillsDetected) ? resume.skillsDetected : [];
  const averageInterviewScore = interviews.length
    ? Math.round(interviews.reduce((sum, item) => sum + (item.score || 0), 0) / interviews.length)
    : 0;
  const resumeScore = resume
    ? Math.min(100, 45 + skills.length * 4 + (resume.summary ? 10 : 0))
    : 0;
  const interviewScore = interviews.length ? averageInterviewScore : 0;
  const profileScore = (user.name ? 50 : 0) + (user.emailVerified ? 25 : 0) + (resume ? 25 : 0);
  const score = Math.round(resumeScore * 0.3 + interviewScore * 0.55 + profileScore * 0.15);

  const category = score >= 75 && interviews.length >= 2 && resume
    ? "Placement Ready"
    : score >= 55
      ? "High Potential Candidate"
      : "Needs Improvement";

  const weakTopics = new Map();
  for (const interview of interviews) {
    for (const question of interview.questions || []) {
      if (question.topic && question.score != null && question.score < 65) {
        weakTopics.set(question.topic, (weakTopics.get(question.topic) || 0) + 1);
      }
    }
  }

  const strengths = [];
  if (resume?.strengths?.length) strengths.push(...resume.strengths.slice(0, 3));
  if (interviews.length && averageInterviewScore >= 70) strengths.push("Consistent interview performance");
  if (skills.length >= 5) strengths.push(`Relevant skills identified: ${skills.slice(0, 4).join(", ")}`);

  const gaps = [];
  if (!resume) gaps.push("Upload a resume to identify role-specific skill gaps.");
  if (!interviews.length) gaps.push("Complete a mock interview to establish a performance baseline.");
  if (interviews.length && averageInterviewScore < 70) gaps.push("Practice explaining technical decisions with clear examples.");
  for (const [topic] of [...weakTopics.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)) {
    gaps.push(`Review ${topic} and practise applying it to a real scenario.`);
  }
  if (!user.emailVerified) gaps.push("Verify your email to secure your account and complete your profile.");

  const roadmap = [];
  for (const gap of gaps.slice(0, 4)) roadmap.push({ title: gap, completed: false });
  if (!roadmap.length) {
    roadmap.push({ title: "Keep your interview skills fresh with a weekly practice session.", completed: false });
  }

  if (saveSnapshot) {
    const lastSnapshot = user.readinessHistory.at(-1);
    const changed = !lastSnapshot || lastSnapshot.category !== category || Math.abs(lastSnapshot.score - score) >= 3;
    const isNewDay = !lastSnapshot || new Date(lastSnapshot.createdAt).toDateString() !== new Date().toDateString();
    if (changed || isNewDay) {
      user.readinessHistory.push({ score, category });
      if (user.readinessHistory.length > 30) user.readinessHistory = user.readinessHistory.slice(-30);
      await user.save();
    }
  }

  return {
    score,
    category,
    breakdown: { resume: resumeScore, interviews: interviewScore, profile: profileScore },
    averageInterviewScore,
    interviewsCompleted: interviews.length,
    resumeSkills: skills,
    resumeUploaded: Boolean(resume),
    resumeSummary: resume?.summary || "",
    recommendedDomains: resume?.recommendedDomains || [],
    strengths,
    gaps,
    roadmap,
    history: (user.readinessHistory || []).map(({ score: snapshotScore, category: snapshotCategory, createdAt }) => ({
      score: snapshotScore,
      category: snapshotCategory,
      date: createdAt,
    })),
  };
};

module.exports = { evaluateReadiness };
