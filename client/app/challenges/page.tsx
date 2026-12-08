"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Award, CalendarDays, Check, Clock3, Send, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";

type Submission = { score: number; feedback: string; strengths?: string[] };
type Challenge = { id: string; category: string; difficulty: string; prompt: string; submission?: Submission | null };
type Stats = { completed: number; points: number; streak: number; bestStreak: number; badges: { id: string; title: string; description: string }[] };
type Leader = { rank: number; name: string; points: number; completed: number; averageScore: number };

export default function ChallengesPage() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoading && !isLoggedIn) router.replace("/login");
    if (isLoggedIn) void Promise.all([axiosInstance.get("/api/challenges"), axiosInstance.get("/api/challenges/leaderboard")]).then(([daily, leaderboard]) => { setChallenges(daily.data.challenges || []); setStats(daily.data.stats); setLeaders(leaderboard.data.leaderboard || []); }).catch(() => setError("Could not load challenges. Please refresh the page."));
  }, [isLoading, isLoggedIn, router]);

  const submit = async (challenge: Challenge) => {
    setBusy(challenge.id); setError("");
    try {
      const { data } = await axiosInstance.post(`/api/challenges/${challenge.id}/submit`, { answer: answers[challenge.id] || "" });
      setChallenges((items) => items.map((item) => item.id === challenge.id ? { ...item, submission: data.submission } : item));
      const refreshed = await axiosInstance.get("/api/challenges"); setStats(refreshed.data.stats);
      const ranked = await axiosInstance.get("/api/challenges/leaderboard"); setLeaders(ranked.data.leaderboard || []);
    } catch (e) { setError((e as { response?: { data?: { message?: string } } }).response?.data?.message || "Could not submit your answer."); }
    finally { setBusy(""); }
  };

  if (isLoading || !isLoggedIn) return <main className="min-h-[60vh] bg-[#f7f8fc]" />;
  return <main className="min-h-screen bg-[#f7f8fc] px-4 py-8 text-slate-950 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl">
    <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft size={16} />Dashboard</Link>
    <section className="mt-5 flex flex-col justify-between gap-5 rounded-3xl bg-[#111b35] p-6 text-white sm:p-9 lg:flex-row lg:items-end"><div><p className="text-xs font-semibold uppercase tracking-[.17em] text-blue-200">Daily practice</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Challenge your interview skills.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Work through short prompts across technical, HR, aptitude, and project discussions. Each response gets AI feedback and a score.</p></div><div className="grid grid-cols-3 gap-2 sm:gap-3">{[{ label: "Points", value: stats?.points || 0 }, { label: "Day streak", value: stats?.streak || 0 }, { label: "Completed", value: stats?.completed || 0 }].map((item) => <div key={item.label} className="min-w-20 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-center"><p className="text-xl font-semibold">{item.value}</p><p className="mt-1 text-[10px] text-slate-300">{item.label}</p></div>)}</div></section>
    {error && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1fr_340px]">
      <section className="space-y-4">{challenges.map((challenge) => <article key={challenge.id} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">{challenge.category}</span><span className="text-xs text-slate-500">{challenge.difficulty}</span></div><span className="inline-flex items-center gap-1.5 text-xs text-slate-400"><CalendarDays size={14} />Today</span></div><h2 className="mt-4 text-base font-medium leading-7 text-slate-900">{challenge.prompt}</h2>{challenge.submission ? <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4"><div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800"><Check size={15} />Submitted</span><span className="text-lg font-semibold text-emerald-900">{challenge.submission.score}<span className="text-xs font-medium">/100</span></span></div><p className="mt-2 text-sm leading-6 text-emerald-950">{challenge.submission.feedback}</p></div> : <><label htmlFor={`answer-${challenge.id}`} className="sr-only">Your answer</label><textarea id={`answer-${challenge.id}`} value={answers[challenge.id] || ""} onChange={(event) => setAnswers((current) => ({ ...current, [challenge.id]: event.target.value }))} maxLength={5000} rows={4} placeholder="Write at least 20 characters. Explain your reasoning…" className="mt-4 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm leading-6 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /><div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><span className="text-xs text-slate-400">{(answers[challenge.id] || "").length}/5,000 characters</span><Button onClick={() => void submit(challenge)} disabled={busy === challenge.id || (answers[challenge.id] || "").trim().length < 20} className="h-10 rounded-lg bg-blue-700 text-white hover:bg-blue-800">{busy === challenge.id ? "Evaluating…" : "Submit for feedback"}<Send size={14} className="ml-2" /></Button></div></>}</article>)}{!challenges.length && <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading today’s challenges…</div>}</section>
      <aside className="space-y-5"><section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><Trophy size={17} className="text-blue-700" /><h2 className="font-semibold">Weekly leaderboard</h2></div><p className="mt-1 text-xs text-slate-500">Points earned in the last seven days</p><div className="mt-4 space-y-3">{leaders.slice(0, 10).map((leader) => <div key={leader.rank} className="flex items-center gap-3"><span className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">{leader.rank}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{leader.name}</p><p className="text-[10px] text-slate-400">{leader.completed} submissions · avg {leader.averageScore}</p></div><span className="text-xs font-semibold text-slate-700">{leader.points}</span></div>)}{!leaders.length && <p className="text-xs text-slate-500">Scores will appear here after the first submissions.</p>}</div></section><section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><Award size={17} className="text-amber-600" /><h2 className="font-semibold">Achievements</h2></div><div className="mt-4 space-y-3">{stats?.badges.map((badge) => <div key={badge.id} className="flex gap-3 rounded-xl bg-amber-50/70 p-3"><Award size={16} className="mt-0.5 shrink-0 text-amber-700" /><div><p className="text-xs font-semibold text-amber-950">{badge.title}</p><p className="mt-1 text-[10px] leading-4 text-amber-900/70">{badge.description}</p></div></div>)}{!stats?.badges.length && <p className="text-xs leading-5 text-slate-500">Complete a challenge to earn your first achievement.</p>}</div><div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500"><Clock3 size={14} />Best streak: {stats?.bestStreak || 0} days</div></section></aside>
    </div>
  </div></main>;
}
