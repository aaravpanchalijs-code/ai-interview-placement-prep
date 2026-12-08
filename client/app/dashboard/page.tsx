"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, ArrowUpRight, Award, BarChart3, BriefcaseBusiness, Building2, Check, CheckCircle2, ChevronRight, Clock3, FileText, LockKeyhole, MonitorSmartphone, ShieldCheck, Target, TrendingUp, Trophy, UploadCloud, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";

type Interview = { id: string; topic: string; mode: "standard" | "company"; company?: string; targetRole?: string; score: number; duration: number; questionsAnswered: number; date: string; report?: { summary?: string; strengths?: string[]; improvements?: string[] } };
type Readiness = { score: number; category: string; breakdown: { resume: number; interviews: number; profile: number }; interviewsCompleted: number; resumeUploaded: boolean; resumeSummary: string; resumeSkills: string[]; strengths: string[]; gaps: string[]; roadmap: { title: string; completed: boolean }[]; history: { score: number; category: string; date: string }[] };
type Session = { sessionId: string; device: string; createdAt: string; expiresAt: string; current: boolean };
type ChallengeStats = { completed: number; points: number; streak: number; badges: { id: string; title: string; description: string }[] };

const domains = ["JavaScript/Node.js", "React", "Python", "Data Science", "DevOps", "System Design", "Database Design", "General"];
const companies = ["Google", "Amazon", "Microsoft", "TCS", "Infosys", "Startup"];
const formatDate = (date: string) => new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

function ResumeUpload({ onComplete }: { onComplete: (readiness?: Readiness) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async () => {
    if (!file) return;
    setBusy(true); setError(""); setSuccess("");
    const body = new FormData(); body.append("resume", file);
    try {
      const { data } = await axiosInstance.post("/api/resume/analyze", body, { headers: { "Content-Type": "multipart/form-data" } });
      setSuccess("Resume analysed and saved to your preparation profile.");
      setFile(null);
      onComplete(data.readiness);
    } catch (requestError) {
      const response = (requestError as { response?: { data?: { message?: string; error?: string } } }).response?.data;
      setError(response?.message || response?.error || "Could not analyse this file. Upload a text-based PDF or TXT file under 5 MB.");
    } finally { setBusy(false); }
  };

  return <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
    <div className="flex items-start gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><FileText size={19} /></div><div><h3 className="font-semibold text-slate-950">Resume analysis</h3><p className="mt-1 text-xs leading-5 text-slate-500">Save your skills and recommendations to your readiness plan.</p></div></div>
    <label className="mt-5 flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/50">
      <UploadCloud size={22} className="text-slate-500" />
      <span className="mt-2 text-sm font-medium text-slate-700">{file ? file.name : "Choose a resume to analyse"}</span>
      <span className="mt-1 text-xs text-slate-500">PDF or TXT · Up to 5 MB</span>
      <input type="file" accept=".pdf,.txt,application/pdf,text/plain" className="sr-only" onChange={(event) => { const selected = event.target.files?.[0] || null; setError(""); if (selected && selected.size > 5 * 1024 * 1024) { setFile(null); setError("This file is over the 5 MB limit."); } else setFile(selected); }} />
    </label>
    {error && <p role="alert" className="mt-3 text-xs text-rose-700">{error}</p>}
    {success && <p className="mt-3 text-xs text-emerald-700">{success}</p>}
    <Button onClick={submit} disabled={!file || busy} className="mt-4 h-10 w-full rounded-lg bg-blue-700 text-white hover:bg-blue-800">{busy ? "Analysing…" : "Analyse resume"}</Button>
  </div>;
}

export default function DashboardPage() {
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading, user } = useAuth();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [challengeStats, setChallengeStats] = useState<ChallengeStats | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activity, setActivity] = useState<{ type: string; device: string; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDomain, setSelectedDomain] = useState("React");
  const [selectedCompany, setSelectedCompany] = useState("Google");
  const [targetRole, setTargetRole] = useState("Frontend Engineer");
  const [newPassword, setNewPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [securityMessage, setSecurityMessage] = useState("");

  const reload = async () => {
    const [historyResult, readinessResult, challengeResult, sessionsResult, activityResult] = await Promise.allSettled([
      axiosInstance.get("/api/interviews"),
      axiosInstance.get("/api/readiness"),
      axiosInstance.get("/api/challenges"),
      axiosInstance.get("/api/auth/sessions"),
      axiosInstance.get("/api/auth/activity"),
    ]);
    if (historyResult.status === "fulfilled") setInterviews(historyResult.value.data.interviews || []);
    if (readinessResult.status === "fulfilled") setReadiness(readinessResult.value.data.readiness);
    if (challengeResult.status === "fulfilled") setChallengeStats(challengeResult.value.data.stats);
    if (sessionsResult.status === "fulfilled") setSessions(sessionsResult.value.data.sessions || []);
    if (activityResult.status === "fulfilled") setActivity(activityResult.value.data.activity || []);
    setLoading(false);
  };

  useEffect(() => { if (!authLoading && !isLoggedIn) router.replace("/login"); if (isLoggedIn) void reload(); }, [authLoading, isLoggedIn, router]);

  const average = useMemo(() => interviews.length ? Math.round(interviews.reduce((sum, item) => sum + item.score, 0) / interviews.length) : 0, [interviews]);
  const best = interviews.length ? Math.max(...interviews.map((item) => item.score)) : 0;
  const totalTime = interviews.reduce((sum, item) => sum + item.duration, 0);
  const startInterview = (mode: "standard" | "company") => {
    const query = new URLSearchParams({ domain: selectedDomain, role: targetRole, mode });
    if (mode === "company") query.set("company", selectedCompany);
    router.push(`/interview?${query.toString()}`);
  };

  const revokeSession = async (sessionId: string) => {
    try { await axiosInstance.delete(`/api/auth/sessions/${encodeURIComponent(sessionId)}`); setSessions((items) => items.filter((item) => item.sessionId !== sessionId)); setSecurityMessage("Session signed out."); }
    catch { setSecurityMessage("Could not sign out that session."); }
  };

  const changePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSecurityMessage("");
    try {
      const { data } = await axiosInstance.post("/api/auth/change-password", { currentPassword, newPassword });
      setSecurityMessage(data.message); setCurrentPassword(""); setNewPassword(""); void reload();
    } catch (requestError) {
      setSecurityMessage((requestError as { response?: { data?: { message?: string } } }).response?.data?.message || "Could not update your password.");
    }
  };

  if (authLoading || !isLoggedIn) return <main className="min-h-[60vh] bg-[#f7f8fc]" />;

  return <main className="min-h-screen bg-[#f7f8fc] text-slate-950">
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-blue-700">Your preparation workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Welcome back, {user?.name?.split(" ")[0] || "there"}</h1><p className="mt-2 text-sm text-slate-500">A clear view of your practice, progress, and next steps.</p></div>
        <Button onClick={() => startInterview("standard")} className="h-11 rounded-xl bg-blue-700 px-5 text-white hover:bg-blue-800">Start an interview <ArrowRight className="ml-2" size={16} /></Button>
      </section>

      {loading ? <div className="mt-8 grid gap-4 md:grid-cols-4"><div className="h-28 animate-pulse rounded-2xl bg-white" /><div className="h-28 animate-pulse rounded-2xl bg-white" /><div className="h-28 animate-pulse rounded-2xl bg-white" /><div className="h-28 animate-pulse rounded-2xl bg-white" /></div> : <>
        <section className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Completed interviews", value: interviews.length, sub: "Sessions with a final report", icon: BriefcaseBusiness },
            { label: "Average score", value: interviews.length ? `${average}%` : "—", sub: interviews.length ? "Across completed sessions" : "Complete a session to begin", icon: BarChart3 },
            { label: "Personal best", value: interviews.length ? `${best}%` : "—", sub: "Your highest interview score", icon: Award },
            { label: "Practice time", value: totalTime >= 60 ? `${Math.floor(totalTime / 60)}h ${totalTime % 60}m` : `${totalTime}m`, sub: `Challenge streak: ${challengeStats?.streak || 0} days`, icon: Clock3 },
          ].map(({ label, value, sub, icon: Icon }) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><div className="flex items-start justify-between gap-2"><p className="text-xs font-medium text-slate-500">{label}</p><Icon size={17} className="text-slate-400" /></div><p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-[11px] leading-5 text-slate-500">{sub}</p></article>)}
        </section>

        <div className="mt-7 grid gap-5 xl:grid-cols-[1.3fr_.7fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-blue-700">Placement readiness</p><h2 className="mt-2 text-xl font-semibold tracking-tight">Know what to focus on next.</h2><p className="mt-1 text-sm text-slate-500">Combines resume insights and completed interview results.</p></div><span className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${readiness?.category === "Placement Ready" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-800"}`}>{readiness?.category || "Building your baseline"}</span></div>
            <div className="mt-7 grid gap-6 md:grid-cols-[180px_1fr] md:items-center">
              <div className="relative mx-auto grid h-40 w-40 place-items-center rounded-full" style={{ background: `conic-gradient(#2563eb ${readiness?.score || 0}%, #e8edf5 0)` }}><div className="grid h-[8.1rem] w-[8.1rem] place-items-center rounded-full bg-white text-center"><div><p className="text-3xl font-semibold tracking-tight">{readiness?.score ?? "—"}</p><p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">out of 100</p></div></div></div>
              <div className="space-y-4">
                {[{ label: "Resume profile", score: readiness?.breakdown.resume || 0 }, { label: "Interview performance", score: readiness?.breakdown.interviews || 0 }, { label: "Profile completeness", score: readiness?.breakdown.profile || 0 }].map((item) => <div key={item.label}><div className="mb-1.5 flex justify-between text-xs"><span className="font-medium text-slate-700">{item.label}</span><span className="text-slate-500">{item.score}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${item.score}%` }} /></div></div>)}
                <p className="pt-1 text-xs leading-5 text-slate-500">{readiness?.interviewsCompleted ? `${readiness.interviewsCompleted} completed interview${readiness.interviewsCompleted === 1 ? "" : "s"} counted in your score.` : "Complete a mock interview to establish your performance baseline."}</p>
              </div>
            </div>
            {(readiness?.gaps?.length || 0) > 0 && <div className="mt-6 grid gap-2 sm:grid-cols-2">{readiness?.gaps.slice(0, 2).map((gap) => <div key={gap} className="flex gap-2 rounded-xl bg-amber-50/80 p-3 text-xs leading-5 text-amber-900"><Target size={15} className="mt-0.5 shrink-0 text-amber-700" />{gap}</div>)}</div>}
            {(readiness?.history?.length || 0) > 1 && <div className="mt-6 border-t border-slate-100 pt-4"><p className="text-xs font-semibold text-slate-700">Progress history</p><div className="mt-3 flex items-end gap-2">{readiness?.history.slice(-8).map((point, index) => <div key={`${point.date}-${index}`} title={`${point.score} · ${formatDate(point.date)}`} className="flex flex-1 flex-col items-center gap-1"><div className="w-full max-w-7 rounded-t bg-blue-600/80" style={{ height: `${Math.max(7, point.score * 0.45)}px` }} /><span className="text-[9px] text-slate-400">{new Date(point.date).toLocaleDateString(undefined, { month: "numeric", day: "numeric" })}</span></div>)}</div></div>}
          </section>

          <ResumeUpload onComplete={(value) => { if (value) setReadiness(value); }} />
        </div>

        <div className="mt-7 grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-blue-700">Interview setup</p><h2 className="mt-2 text-lg font-semibold">Choose your next session.</h2></div><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Target size={19} /></span></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="space-y-1.5"><label htmlFor="domain" className="text-xs font-medium text-slate-600">Practice domain</label><select id="domain" value={selectedDomain} onChange={(event) => setSelectedDomain(event.target.value)} className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{domains.map((domain) => <option key={domain}>{domain}</option>)}</select></div><div className="space-y-1.5"><label htmlFor="role" className="text-xs font-medium text-slate-600">Target role</label><Input id="role" value={targetRole} onChange={(event) => setTargetRole(event.target.value)} className="h-11 rounded-lg border-slate-300" placeholder="Frontend Engineer" /></div></div>
            <Button onClick={() => startInterview("standard")} className="mt-4 h-10 w-full rounded-lg bg-slate-900 text-white hover:bg-slate-800">Start adaptive interview <ArrowRight className="ml-2" size={15} /></Button>
            <div className="mt-5 border-t border-slate-100 pt-4"><p className="text-xs font-semibold text-slate-700">Company interview simulation</p><div className="mt-2 flex gap-2"><select aria-label="Company profile" value={selectedCompany} onChange={(event) => setSelectedCompany(event.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm">{companies.map((company) => <option key={company}>{company}</option>)}</select><Button onClick={() => startInterview("company")} variant="outline" className="h-10 shrink-0 rounded-lg border-slate-300">Practice <ArrowUpRight className="ml-1.5" size={14} /></Button></div></div>
          </section>

          <section className="relative overflow-hidden rounded-2xl bg-[#111b35] p-5 text-white sm:p-6">
            <div className="absolute -right-8 -top-10 h-44 w-44 rounded-full bg-blue-500/20 blur-2xl" />
            <div className="relative flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-cyan-300">Daily practice</p><h2 className="mt-2 text-lg font-semibold">A small challenge, every day.</h2><p className="mt-2 max-w-sm text-sm leading-6 text-slate-300">Sharpen technical, aptitude, domain, and communication skills alongside your interview sessions.</p></div><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-cyan-200"><Trophy size={19} /></span></div>
            <div className="relative mt-6 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/5 p-3"><div><p className="text-lg font-semibold">{challengeStats?.streak || 0}</p><p className="text-[10px] text-slate-400">day streak</p></div><div><p className="text-lg font-semibold">{challengeStats?.completed || 0}</p><p className="text-[10px] text-slate-400">completed</p></div><div><p className="text-lg font-semibold">{challengeStats?.points || 0}</p><p className="text-[10px] text-slate-400">points</p></div></div>
            <Link href="/challenges" className="relative mt-4 inline-flex h-10 items-center rounded-lg bg-white px-4 text-sm font-semibold text-[#111b35] hover:bg-slate-100">Open challenge arena <ArrowRight className="ml-2" size={15} /></Link>
          </section>
        </div>

        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-blue-700">Your practice history</p><h2 className="mt-2 text-lg font-semibold">Recent interview reports</h2></div><span className="text-xs text-slate-500">{interviews.length} completed</span></div>
          {interviews.length ? <div className="mt-5 divide-y divide-slate-100">{interviews.slice(0, 6).map((interview) => <article key={interview.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"><div className="flex min-w-0 items-start gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">{interview.mode === "company" ? <Building2 size={18} /> : <BriefcaseBusiness size={18} />}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{interview.topic}{interview.company ? ` · ${interview.company}` : ""}</p><p className="mt-1 text-xs text-slate-500">{formatDate(interview.date)} · {interview.questionsAnswered} questions · {interview.duration} min</p>{interview.report?.summary && <p className="mt-2 line-clamp-2 max-w-2xl text-xs leading-5 text-slate-500">{interview.report.summary}</p>}</div></div><span className={`w-fit rounded-lg px-3 py-1.5 text-sm font-semibold ${interview.score >= 75 ? "bg-emerald-50 text-emerald-700" : interview.score >= 55 ? "bg-blue-50 text-blue-800" : "bg-amber-50 text-amber-800"}`}>{interview.score}/100</span></article>)}</div> : <div className="mt-5 rounded-xl bg-slate-50 px-5 py-8 text-center"><p className="text-sm font-medium text-slate-800">Your first report starts with one practice session.</p><p className="mt-1 text-xs text-slate-500">Choose a domain above to begin.</p></div>}
        </section>

        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-start gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-700"><ShieldCheck size={19} /></div><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-blue-700">Security centre</p><h2 className="mt-1 text-lg font-semibold">Keep your account protected.</h2><p className="mt-1 text-xs text-slate-500">Manage active sessions, recent activity, and your password.</p></div></div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-700">Active sessions</p><span className="text-[11px] text-slate-400">{sessions.length} session{sessions.length === 1 ? "" : "s"}</span></div><div className="mt-2 space-y-2">{sessions.length ? sessions.map((session) => <div key={session.sessionId} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"><MonitorSmartphone size={16} className="shrink-0 text-slate-500" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-slate-800">{session.device}</p><p className="mt-0.5 text-[10px] text-slate-500">{session.current ? "This device" : `Signed in ${formatDate(session.createdAt)}`}</p></div>{!session.current && <button onClick={() => revokeSession(session.sessionId)} aria-label="Revoke session" className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"><X size={15} /></button>}</div>) : <p className="text-xs text-slate-500">No active sessions were returned.</p>}</div>
              <div className="mt-4"><p className="text-xs font-semibold text-slate-700">Recent account activity</p>{activity.slice(0, 3).map((event, index) => <p key={`${event.type}-${index}`} className="mt-2 flex items-center gap-2 text-[11px] text-slate-500"><Activity size={13} />{event.type.replaceAll("_", " ")} · {formatDate(event.createdAt)}</p>)}</div>
            </div>
            <form onSubmit={changePassword} className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-700">Update password</p><div className="mt-3 space-y-2"><Input type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Current password" className="h-10 rounded-lg border-slate-300 bg-white text-xs" /><Input type="password" autoComplete="new-password" minLength={10} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password · 10+ characters" className="h-10 rounded-lg border-slate-300 bg-white text-xs" /></div><Button type="submit" variant="outline" className="mt-3 h-9 rounded-lg border-slate-300 bg-white text-xs">Change password</Button>{securityMessage && <p className="mt-2 text-xs text-slate-600">{securityMessage}</p>}<p className="mt-3 text-[10px] leading-4 text-slate-400">Use uppercase, lowercase, a number, and a symbol. Other sessions will be signed out.</p></form>
          </div>
        </section>

        {readiness?.strengths?.length ? <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex items-center gap-2"><TrendingUp size={17} className="text-emerald-700" /><h2 className="text-sm font-semibold">What’s working well</h2></div><div className="mt-4 grid gap-2 sm:grid-cols-2">{readiness.strengths.slice(0, 4).map((strength) => <p key={strength} className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-3 text-xs leading-5 text-emerald-900"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-700" />{strength}</p>)}</div></section> : null}
      </>}
    </div>
  </main>;
}
