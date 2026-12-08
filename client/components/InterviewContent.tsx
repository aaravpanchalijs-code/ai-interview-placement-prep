"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Check, CircleAlert, Clock3, MessageSquareText, Send, SkipForward, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";

type ChatMessage = { id: string; kind: "question" | "answer" | "feedback" | "system"; content: string; time: Date };
type Report = { overallScore: number; summary: string; strengths: string[]; improvements: string[]; difficultyProgression: { question: number; difficulty: string; score: number; skipped: boolean }[]; company?: string; interviewMode?: string };

const InterviewContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const domain = searchParams.get("domain") || "General";
  const mode = searchParams.get("mode") === "company" ? "company" : "standard";
  const company = searchParams.get("company") || "";
  const targetRole = searchParams.get("role") || "";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [questionNumber, setQuestionNumber] = useState(1);
  const [maxQuestions, setMaxQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState("medium");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => { if (!authLoading && !isLoggedIn) router.replace("/login"); }, [authLoading, isLoggedIn, router]);
  useEffect(() => { if (report) return; const timer = window.setInterval(() => setSeconds((time) => time + 1), 1000); return () => window.clearInterval(timer); }, [report]);

  const startInterview = useCallback(async () => {
    setStarting(true); setError("");
    try {
      const { data } = await axiosInstance.post("/api/interviews/start", { domain, mode, company, targetRole, maxQuestions: 5, difficulty: "medium" });
      setSessionId(data.sessionId); setQuestionNumber(data.questionNumber || 1); setMaxQuestions(data.maxQuestions || 5); setDifficulty(data.difficulty || "medium");
      setMessages([{ id: "first-question", kind: "question", content: data.question, time: new Date() }]);
    } catch (requestError) {
      const response = (requestError as { response?: { data?: { message?: string } } }).response?.data;
      setError(response?.message || "Could not start the interview. Check your connection and AI configuration.");
    } finally { setStarting(false); }
  }, [company, domain, mode, targetRole]);

  useEffect(() => { if (isLoggedIn) void startInterview(); }, [isLoggedIn, startInterview]);

  const elapsed = useMemo(() => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`, [seconds]);

  const submitAnswer = async (skip = false) => {
    if (!sessionId || loading || (!skip && !answer.trim())) return;
    setError(""); setLoading(true);
    const submittedAnswer = answer.trim();
    try {
      const { data } = await axiosInstance.post("/api/interviews/submit-answer", { sessionId, answer: submittedAnswer, skipped: skip });
      const now = new Date();
      setMessages((current) => [
        ...current,
        ...(skip ? [] : [{ id: `answer-${now.getTime()}`, kind: "answer" as const, content: submittedAnswer, time: now }]),
        { id: `feedback-${now.getTime()}`, kind: "feedback", content: data.feedback, time: now },
      ]);
      setAnswer("");
      if (data.isComplete) {
        setReport(data.report);
      } else {
        const nextTime = new Date();
        setMessages((current) => [...current, { id: `question-${nextTime.getTime()}`, kind: "question", content: data.nextQuestion, time: nextTime }]);
        setQuestionNumber(data.questionNumber || questionNumber + 1);
        setDifficulty(data.difficulty || difficulty);
      }
    } catch (requestError) {
      const response = (requestError as { response?: { data?: { message?: string } } }).response?.data;
      setError(response?.message || "Your answer could not be evaluated. Try again.");
    } finally { setLoading(false); }
  };

  if (authLoading || !isLoggedIn) return null;

  return <main className="min-h-[calc(100vh-4rem)] bg-[#f7f8fc] px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
    <div className="mx-auto max-w-6xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft size={16} /> Dashboard</Link><span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500"><Clock3 size={14} />{elapsed}</span></div>

      <div className="grid gap-5 lg:grid-cols-[.72fr_1.28fr]">
        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><p className="text-xs font-semibold uppercase tracking-[.16em] text-blue-700">Interview brief</p><h1 className="mt-2 text-2xl font-semibold tracking-tight">{mode === "company" ? `${company} interview` : `${domain} practice`}</h1><p className="mt-1 text-sm text-slate-500">{targetRole || domain}{mode === "company" ? " · company-specific simulation" : " · adaptive technical round"}</p><div className="mt-5 space-y-3 border-t border-slate-100 pt-4"><div className="flex items-center justify-between text-xs"><span className="text-slate-500">Progress</span><span className="font-semibold text-slate-800">{Math.min(questionNumber, maxQuestions)} of {maxQuestions}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${Math.min(100, (Math.max(0, questionNumber - 1) / maxQuestions) * 100)}%` }} /></div><div className="flex items-center justify-between text-xs"><span className="text-slate-500">Current difficulty</span><span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold capitalize text-blue-800">{difficulty}</span></div><div className="flex items-center justify-between text-xs"><span className="text-slate-500">Format</span><span className="inline-flex items-center gap-1.5 font-medium text-slate-700">{mode === "company" ? <Building2 size={13} /> : <Target size={13} />}{mode === "company" ? company : "Adaptive"}</span></div></div></section>
          <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5"><div className="flex items-center gap-2 text-blue-900"><Sparkles size={16} /><h2 className="text-sm font-semibold">How the interview adapts</h2></div><p className="mt-2 text-xs leading-5 text-blue-900/75">Your response is scored for technical accuracy, clarity, and reasoning. Strong answers lead to deeper questions; missed or skipped questions bring the next topic back to fundamentals.</p></section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><MessageSquareText size={16} className="text-slate-500" /><h2 className="text-sm font-semibold">A useful reminder</h2></div><p className="mt-2 text-xs leading-5 text-slate-500">Think aloud. Explain your assumptions and use a concrete example when you can.</p></section>
        </aside>

        <section className="flex min-h-[70vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 sm:px-6"><div><p className="text-sm font-semibold">Interview room</p><p className="mt-0.5 text-xs text-slate-500">Your answers are saved to this session</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Live</span></div>

          {starting ? <div className="grid flex-1 place-items-center p-10 text-center"><div><div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-blue-700 border-t-transparent" /><p className="mt-4 text-sm font-medium text-slate-800">Preparing your first question…</p><p className="mt-1 text-xs text-slate-500">Personalising the session for {domain}</p></div></div> : <>
            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6 sm:py-7">
              {messages.map((message) => <div key={message.id} className={`flex ${message.kind === "answer" ? "justify-end" : "justify-start"}`}>
                {message.kind === "feedback" ? <div className="max-w-[90%] rounded-2xl border border-emerald-100 bg-emerald-50/80 px-4 py-3.5 sm:max-w-[82%]"><div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-800"><Check size={13} />Answer feedback</div><p className="text-sm leading-6 text-emerald-950">{message.content}</p></div> : message.kind === "system" ? <p role="alert" className="max-w-[90%] rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900">{message.content}</p> : <div className={`max-w-[90%] rounded-2xl px-4 py-3.5 sm:max-w-[82%] ${message.kind === "answer" ? "rounded-br-md bg-[#111b35] text-white" : "rounded-bl-md bg-slate-100 text-slate-900"}`}><p className={`mb-1.5 text-[10px] font-semibold uppercase tracking-wide ${message.kind === "answer" ? "text-slate-300" : "text-slate-500"}`}>{message.kind === "answer" ? "Your response" : "Interviewer · question"}</p><p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p></div>}
              </div>)}
              {loading && <div className="flex justify-start"><div className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-500"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-600" /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-600 [animation-delay:140ms]" /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-600 [animation-delay:280ms]" />Evaluating your answer</div></div>}
              {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><CircleAlert size={15} className="mt-0.5 shrink-0" />{error}</p>}
            </div>
            {!report ? <form onSubmit={(event) => { event.preventDefault(); void submitAnswer(false); }} className="border-t border-slate-200 bg-slate-50/70 p-4 sm:p-5"><label htmlFor="answer" className="mb-2 block text-xs font-semibold text-slate-700">Your answer</label><textarea id="answer" value={answer} onChange={(event) => setAnswer(event.target.value)} disabled={loading} maxLength={5000} rows={4} placeholder="Share your thinking, approach, and an example…" className="w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm leading-6 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60" /><div className="mt-3 flex flex-col-reverse justify-between gap-2 sm:flex-row sm:items-center"><span className="text-[10px] text-slate-400">{answer.length}/5,000 characters</span><div className="flex gap-2"><Button type="button" variant="outline" disabled={loading} onClick={() => void submitAnswer(true)} className="h-10 rounded-lg border-slate-300"><SkipForward className="mr-1.5" size={14} />Skip</Button><Button type="submit" disabled={loading || !answer.trim()} className="h-10 rounded-lg bg-blue-700 px-4 text-white hover:bg-blue-800">Send answer <Send className="ml-2" size={14} /></Button></div></div></form> : <div className="border-t border-slate-200 bg-slate-50 p-4 sm:p-6"><div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><p className="text-xs font-semibold uppercase tracking-[.16em] text-blue-700">Session report</p><div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-2xl font-semibold">{report.overallScore}<span className="ml-1 text-sm font-medium text-slate-400">/ 100</span></h2><p className="mt-1 text-sm text-slate-600">{report.summary}</p></div><span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">{report.company ? `${report.company} simulation` : domain}</span></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><div><p className="text-xs font-semibold text-emerald-800">Strengths</p><ul className="mt-2 space-y-2">{report.strengths?.length ? report.strengths.map((item) => <li key={item} className="text-xs leading-5 text-slate-600">{item}</li>) : <li className="text-xs text-slate-500">Keep practising to build a stronger pattern.</li>}</ul></div><div><p className="text-xs font-semibold text-amber-800">Areas to revisit</p><ul className="mt-2 space-y-2">{report.improvements?.length ? report.improvements.map((item) => <li key={item} className="text-xs leading-5 text-slate-600">{item}</li>) : <li className="text-xs text-slate-500">No major gaps identified in this session.</li>}</ul></div></div><div className="mt-5 border-t border-slate-100 pt-4"><p className="text-xs font-semibold text-slate-700">Difficulty progression</p><div className="mt-2 flex flex-wrap gap-2">{report.difficultyProgression?.map((item) => <span key={item.question} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] text-slate-600">Q{item.question} · {item.difficulty} · {item.skipped ? "Skipped" : `${item.score}/100`}</span>)}</div></div><div className="mt-5 flex flex-col gap-2 sm:flex-row"><Link href="/dashboard" className="inline-flex h-10 items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800">View dashboard <ArrowRight className="ml-2" size={14} /></Link><Button variant="outline" onClick={() => router.push(`/interview?${new URLSearchParams({ domain, role: targetRole, mode, company }).toString()}`)} className="h-10 rounded-lg border-slate-300">Practise again</Button></div></div></div>}
          </>}
        </section>
      </div>
    </div>
  </main>;
};

export default InterviewContent;
