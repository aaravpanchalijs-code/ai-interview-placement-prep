const Groq = require("groq-sdk");
const Interview = require("../models/Interview.js");
const User = require("../models/User.js");
const { evaluateReadiness } = require("../services/readiness.js");

const DOMAINS = ["JavaScript/Node.js", "React", "Python", "Data Science", "DevOps", "System Design", "Database Design", "General"];
const COMPANIES = {
  Google: "Use structured problem solving, data structures, algorithms, scale, and clear trade-off reasoning.",
  Amazon: "Use customer focus, ownership, measurable outcomes, and concise STAR-style behavioral follow-ups alongside technical depth.",
  Microsoft: "Balance engineering fundamentals, collaboration, accessibility, product thinking, and practical problem solving.",
  TCS: "Emphasize programming fundamentals, databases, communication, practical troubleshooting, and project understanding.",
  Infosys: "Emphasize fundamentals, structured communication, applied problem solving, and clear project explanations.",
  Startup: "Emphasize pragmatic delivery, ownership, product judgement, and trade-offs under limited time and resources.",
};
const getGroq = () => {
  if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY is not configured.");
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
};
const parseJson = (text) => {
  const match = String(text || "").match(/\{[\s\S]*\}/);
  if (!match) throw new Error("AI returned an unreadable evaluation.");
  return JSON.parse(match[0]);
};
const normalize = (text) => String(text || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
const similarity = (a, b) => {
  const left = new Set(normalize(a).split(" ").filter((word) => word.length > 2));
  const right = new Set(normalize(b).split(" ").filter((word) => word.length > 2));
  if (!left.size || !right.size) return 0;
  const intersection = [...left].filter((word) => right.has(word)).length;
  return intersection / (left.size + right.size - intersection);
};
const isDuplicateQuestion = (question, history) => {
  const candidate = normalize(question);
  return !candidate || history.some((entry) => {
    const previous = normalize(entry.question);
    return candidate === previous || similarity(candidate, previous) >= 0.82;
  });
};
const clampDifficulty = (difficulty) => ["easy", "medium", "hard"].includes(difficulty) ? difficulty : "medium";
const nextDifficulty = (current, score, skipped) => {
  const levels = ["easy", "medium", "hard"];
  const index = levels.indexOf(current);
  const shift = skipped || score < 45 ? -1 : score >= 82 ? 1 : 0;
  return levels[Math.max(0, Math.min(levels.length - 1, index + shift))];
};
const companyContext = (interview) => interview.mode === "company"
  ? `Company interview simulation for ${interview.company}. Hiring style: ${COMPANIES[interview.company] || "Use realistic, role-specific questions and evaluate clear reasoning."}`
  : "General mock interview. Adapt naturally to the candidate's demonstrated knowledge.";
const getTranscript = (interview) => interview.questions.map((item, index) => [
  `Question ${index + 1} (${item.difficulty}): ${item.question}`,
  item.answeredAt ? `Candidate: ${item.skipped ? "[skipped]" : item.answer}` : "",
  item.feedback ? `Interviewer feedback: ${item.feedback}` : "",
].filter(Boolean).join("\n")).join("\n\n");

const generateQuestion = async ({ domain, role, companyStyle, difficulty, transcript, priorQuestions, resumeSummary }) => {
  const response = await getGroq().chat.completions.create({
    model: "llama-3.3-70b-versatile",
    temperature: 0.65,
    max_tokens: 220,
    messages: [
      { role: "system", content: `You are an experienced interviewer. Ask exactly one concise, open-ended ${difficulty}-difficulty question for a ${role || domain} role in ${domain}. ${companyStyle} Use resume context if provided. Maintain the ongoing interview context; choose a useful follow-up topic. Do not repeat or paraphrase any listed earlier question. Return ONLY JSON: {"question":"...","topic":"short topic label"}.` },
      { role: "user", content: `Resume context: ${resumeSummary || "None provided"}\nInterview so far:\n${transcript || "No earlier questions"}\nQuestions already asked (avoid all):\n${priorQuestions.map((question) => `- ${question}`).join("\n") || "None"}\nAsk the next question now.` },
    ],
  });
  return parseJson(response.choices[0]?.message?.content || "");
};

const startInterview = async (req, res) => {
  try {
    const { domain, mode = "standard", company = "", targetRole = "", maxQuestions = 5, difficulty = "medium" } = req.body;
    if (!DOMAINS.includes(domain)) return res.status(400).json({ message: "Choose a supported interview domain." });
    if (!["standard", "company"].includes(mode)) return res.status(400).json({ message: "Interview mode must be standard or company." });
    if (mode === "company" && !Object.hasOwn(COMPANIES, company)) return res.status(400).json({ message: "Choose a supported company profile." });
    const count = Math.max(3, Math.min(10, Number.parseInt(maxQuestions, 10) || 5));
    const initialDifficulty = clampDifficulty(difficulty);
    const user = await User.findById(req.userId).select("resumeAnalysis");
    const resumeSummary = user?.resumeAnalysis?.summary || "";
    const prompt = await generateQuestion({ domain, role: targetRole, companyStyle: mode === "company" ? `${companyContext({ mode, company })}` : "", difficulty: initialDifficulty, transcript: "", priorQuestions: [], resumeSummary });
    if (!prompt.question) throw new Error("AI did not provide the first interview question.");

    const interview = await Interview.create({
      userId: req.userId,
      domain,
      mode,
      company: mode === "company" ? company : "",
      targetRole: String(targetRole).slice(0, 100),
      currentDifficulty: initialDifficulty,
      maxQuestions: count,
      questionsAnswered: 0,
      questions: [{ question: prompt.question, topic: prompt.topic || domain, difficulty: initialDifficulty }],
      messages: [{ role: "ai", content: prompt.question }],
    });
    return res.status(201).json({
      sessionId: interview._id,
      question: prompt.question,
      topic: prompt.topic || domain,
      questionNumber: 1,
      maxQuestions: count,
      difficulty: initialDifficulty,
      mode,
      company: interview.company,
    });
  } catch (err) {
    console.error("Start interview error:", err.message);
    return res.status(500).json({ message: "Could not start the interview. Check that the AI service is configured." });
  }
};

const submitAnswer = async (req, res) => {
  try {
    const { sessionId, skipped = false } = req.body;
    const answer = typeof req.body.answer === "string" ? req.body.answer.trim() : "";
    if (!sessionId || (!skipped && !answer)) return res.status(400).json({ message: "An answer or skip action is required." });
    if (answer.length > 5000) return res.status(400).json({ message: "Answers must be 5,000 characters or fewer." });

    const interview = await Interview.findOne({ _id: sessionId, userId: req.userId });
    if (!interview) return res.status(404).json({ message: "Interview session not found." });
    if (interview.isComplete) return res.status(409).json({ message: "This interview has already been completed." });
    const currentQuestion = interview.questions[interview.questions.length - 1];
    if (!currentQuestion || currentQuestion.answeredAt) return res.status(409).json({ message: "The session is not waiting for an answer." });

    if (!skipped) {
      const previousAnswers = interview.questions.filter((item) => item.answeredAt && !item.skipped).map((item) => item.answer);
      const duplicate = previousAnswers.some((previous) => normalize(previous) === normalize(answer) || similarity(previous, answer) >= 0.9);
      if (duplicate) return res.status(409).json({ message: "That answer is too similar to an earlier response. Add a different example or skip this question.", code: "REPEATED_ANSWER" });
    }

    const isFinalQuestion = interview.questionsAnswered + 1 >= interview.maxQuestions;
    let evaluation = { score: 0, feedback: "Question skipped. We'll adjust the next question to revisit the fundamentals.", topic: currentQuestion.topic, nextQuestion: "" };
    if (!skipped) {
      const history = getTranscript(interview);
      const response = await getGroq().chat.completions.create({
        model: "llama-3.3-70b-versatile",
        temperature: 0.2,
        max_tokens: 700,
        messages: [
          { role: "system", content: `Evaluate the current answer from a ${interview.domain} candidate. ${companyContext(interview)} Score fairly from 0 to 100. Consider technical accuracy, completeness, clarity, and reasoning. The previous interview transcript is context; do not ignore it. ${isFinalQuestion ? "This is the final question; include a 2-3 sentence overall summary." : "Do not generate another question in this evaluation."} Return ONLY JSON with keys: score (integer), feedback (2 concise sentences), topic (short label), summary (final overall summary or empty).` },
          { role: "user", content: `Transcript:\n${history}\n\nCurrent question (${currentQuestion.difficulty}): ${currentQuestion.question}\nCandidate answer: ${answer}\n\nEarlier questions to avoid repeating:\n${interview.questions.map((item) => `- ${item.question}`).join("\n")}` },
        ],
      });
      evaluation = parseJson(response.choices[0]?.message?.content || "");
      evaluation.score = Math.max(0, Math.min(100, Math.round(Number(evaluation.score))));
      if (!Number.isFinite(evaluation.score) || !evaluation.feedback) throw new Error("AI returned an invalid answer evaluation.");
    }

    currentQuestion.answer = skipped ? "" : answer;
    currentQuestion.skipped = Boolean(skipped);
    currentQuestion.feedback = String(evaluation.feedback || "");
    currentQuestion.score = skipped ? 0 : evaluation.score;
    currentQuestion.answeredAt = new Date();
    interview.questionsAnswered += 1;
    interview.messages.push({ role: "user", content: skipped ? "[Question skipped]" : answer });
    interview.messages.push({ role: "ai", content: currentQuestion.feedback });

    const updatedDifficulty = nextDifficulty(currentQuestion.difficulty, currentQuestion.score, skipped);
    interview.currentDifficulty = updatedDifficulty;

    if (isFinalQuestion) {
      const scoredQuestions = interview.questions.filter((item) => item.answeredAt);
      const overallScore = Math.round(scoredQuestions.reduce((sum, item) => sum + (item.score || 0), 0) / Math.max(1, scoredQuestions.length));
      const strengths = scoredQuestions.filter((item) => item.score >= 75).map((item) => `${item.topic || interview.domain}: ${item.feedback}`).slice(0, 4);
      const improvements = scoredQuestions.filter((item) => item.skipped || item.score < 65).map((item) => `${item.topic || interview.domain}: ${item.skipped ? "Practise this topic and try the question again." : item.feedback}`).slice(0, 4);
      const progression = scoredQuestions.map((item, index) => ({ question: index + 1, difficulty: item.difficulty, score: item.score, skipped: item.skipped }));
      interview.score = overallScore;
      interview.isComplete = true;
      interview.feedback = String(evaluation.summary || `You completed ${scoredQuestions.length} questions with an overall score of ${overallScore} out of 100.`);
      interview.report = {
        overallScore,
        summary: interview.feedback,
        strengths,
        improvements,
        difficultyProgression: progression,
        interviewMode: interview.mode,
        company: interview.company,
      };
      interview.duration = Math.max(1, Math.round((Date.now() - interview.createdAt.getTime()) / 60000));
      await interview.save();
      const readiness = await evaluateReadiness(req.userId).catch(() => null);
      return res.json({ feedback: currentQuestion.feedback, score: currentQuestion.score, overallScore, report: interview.report, isComplete: true, readiness });
    }

    const priorQuestions = interview.questions.map((item) => item.question);
    const questionContext = getTranscript(interview);
    const generated = await generateQuestion({
      domain: interview.domain,
      role: interview.targetRole,
      companyStyle: companyContext(interview),
      difficulty: updatedDifficulty,
      transcript: questionContext,
      priorQuestions,
      resumeSummary: "",
    });
    let nextQuestion = String(generated.question || "").trim();
    if (isDuplicateQuestion(nextQuestion, interview.questions)) {
      const retry = await generateQuestion({
        domain: interview.domain,
        role: interview.targetRole,
        companyStyle: companyContext(interview),
        difficulty: updatedDifficulty,
        transcript: `${questionContext}\n\nThe last generated question repeated an earlier question. Choose a clearly different topic.`,
        priorQuestions,
        resumeSummary: "",
      });
      nextQuestion = String(retry.question || "").trim();
      generated.topic = retry.topic || generated.topic;
    }
    if (!nextQuestion || isDuplicateQuestion(nextQuestion, interview.questions)) {
      nextQuestion = `Give a practical ${interview.domain} example involving ${evaluation.topic || currentQuestion.topic || "a core concept"}, and explain the trade-offs you would consider.`;
    }

    interview.questions.push({ question: nextQuestion, difficulty: updatedDifficulty, topic: String(generated.topic || evaluation.topic || interview.domain) });
    interview.messages.push({ role: "ai", content: nextQuestion });
    await interview.save();
    return res.json({
      feedback: currentQuestion.feedback,
      score: currentQuestion.score,
      nextQuestion,
      topic: generated.topic || evaluation.topic || currentQuestion.topic,
      questionNumber: interview.questionsAnswered + 1,
      maxQuestions: interview.maxQuestions,
      difficulty: updatedDifficulty,
      isComplete: false,
    });
  } catch (err) {
    console.error("Submit interview answer error:", err.message);
    return res.status(500).json({ message: "Could not evaluate this answer. Please try again." });
  }
};

const getInterviews = async (req, res) => {
  try {
    const interviews = await Interview.find({ userId: req.userId, isComplete: true })
      .select("domain mode company targetRole score duration questionsAnswered report createdAt")
      .sort({ createdAt: -1 });
    return res.json({ interviews: interviews.map((item) => ({
      id: item._id,
      topic: item.domain,
      mode: item.mode,
      company: item.company,
      targetRole: item.targetRole,
      score: item.score,
      duration: item.duration,
      questionsAnswered: item.questionsAnswered,
      report: item.report,
      date: item.createdAt,
    })) });
  } catch (err) {
    console.error("Interview history error:", err.message);
    return res.status(500).json({ message: "Could not load interview history." });
  }
};

const getInterview = async (req, res) => {
  try {
    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId });
    if (!interview) return res.status(404).json({ message: "Interview not found." });
    return res.json({ interview });
  } catch (err) {
    console.error("Interview report error:", err.message);
    return res.status(400).json({ message: "Invalid interview id." });
  }
};

module.exports = { startInterview, submitAnswer, getInterviews, getInterview };
