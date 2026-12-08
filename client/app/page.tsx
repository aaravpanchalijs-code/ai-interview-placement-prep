"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, BarChart3, BriefcaseBusiness, Building2, Check, ChevronRight, Code2, FileText, LockKeyhole, ShieldCheck, Target, Trophy, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const features = [
  { icon: FileText, title: "Resume intelligence", copy: "Surface your strengths, relevant skills, and the interview domains that fit your experience." },
  { icon: Activity, title: "Adaptive interviews", copy: "Questions respond to your answers, adjusting difficulty as you demonstrate what you know." },
  { icon: Building2, title: "Company simulations", copy: "Practise against distinct hiring styles for product teams, services firms, and startups." },
  { icon: BarChart3, title: "Readiness roadmap", copy: "Turn interview feedback into a clear score, skill gaps, and focused next steps." },
  { icon: Trophy, title: "Daily challenges", copy: "Build a consistent habit, compare your results, and track your practice streak." },
  { icon: LockKeyhole, title: "Account security", copy: "Protect your account with verified email, secure sessions, password recovery, and role controls." },
];

const steps = [
  { number: "01", title: "Build your profile", copy: "Create an account and add a resume for relevant recommendations." },
  { number: "02", title: "Choose your practice", copy: "Pick a domain, difficulty, or company interview format." },
  { number: "03", title: "Review and improve", copy: "Get a report after every session and use your roadmap to prepare." },
];

export default function HomePage() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();
  useEffect(() => { if (!isLoading && isLoggedIn) router.replace("/dashboard"); }, [isLoading, isLoggedIn, router]);

  return <main className="overflow-hidden bg-[#f7f8fc] text-slate-950">
    <section className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pb-28 lg:pt-24">
      <div className="absolute -right-48 top-0 h-[32rem] w-[32rem] rounded-full bg-blue-200/50 blur-3xl" />
      <div className="absolute -left-52 bottom-0 h-[26rem] w-[26rem] rounded-full bg-cyan-100/60 blur-3xl" />
      <div className="relative grid items-center gap-14 lg:grid-cols-[1.02fr_.98fr]">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3.5 py-2 text-xs font-semibold text-blue-800 shadow-sm"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Interview practice that adapts to you</div>
          <h1 className="mt-7 text-[2.8rem] font-semibold leading-[1.06] tracking-[-.045em] text-slate-950 sm:text-6xl lg:text-[4.35rem]">Show up ready for the <span className="text-blue-700">conversation</span> that matters.</h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">Practise technical interviews with thoughtful AI feedback, resume-aware questions, and a personal roadmap for what to work on next.</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/register"><Button size="lg" className="h-12 w-full rounded-xl bg-blue-700 px-6 text-white shadow-lg shadow-blue-900/15 hover:bg-blue-800 sm:w-auto">Start practising <ArrowRight className="ml-2" size={17} /></Button></Link>
            <Link href="/login"><Button size="lg" variant="outline" className="h-12 w-full rounded-xl border-slate-300 bg-white px-6 text-slate-800 hover:bg-slate-50 sm:w-auto">Sign in</Button></Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-slate-500">
            {["Resume-based practice", "Actionable feedback", "Progress tracking"].map((item) => <span key={item} className="inline-flex items-center gap-2"><Check size={14} className="text-emerald-600" />{item}</span>)}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl lg:ml-auto">
          <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-blue-200/70 to-cyan-100/40 blur-xl" />
          <div className="relative rounded-[1.7rem] border border-slate-200/90 bg-white p-5 shadow-[0_35px_80px_-38px_rgba(15,23,42,.4)] sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-blue-700">Practice workspace</p><h2 className="mt-1.5 text-lg font-semibold tracking-tight">Your next interview</h2></div>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700">Ready when you are</span>
            </div>
            <div className="mt-5 rounded-2xl bg-[#f6f8fc] p-4 sm:p-5">
              <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-100 text-blue-800"><Code2 size={20} /></div><div><p className="text-sm font-semibold">React · Frontend Engineer</p><p className="mt-0.5 text-xs text-slate-500">Adaptive technical interview</p></div></div>
              <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4"><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Interviewer</p><p className="mt-2 text-sm leading-6 text-slate-700">How would you decide whether state belongs in a component, a shared context, or the URL?</p></div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500"><span className="inline-flex items-center gap-1.5"><Target size={14} />Question 2 of 5</span><span className="inline-flex items-center gap-1.5"><Zap size={14} />Difficulty adapts</span></div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Readiness</p><p className="mt-1 text-xl font-semibold tracking-tight">76<span className="ml-0.5 text-xs font-medium text-slate-400">/100</span></p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-[76%] rounded-full bg-blue-600" /></div></div>
              <div className="rounded-xl border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Next focus</p><p className="mt-1 text-sm font-semibold">System design</p><p className="mt-1 text-[11px] text-slate-500">Based on your recent sessions</p></div>
            </div>
          </div>
          <div className="absolute -bottom-7 -left-7 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-lg sm:flex"><div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Check size={18} /></div><div><p className="text-xs font-semibold">Feedback after every answer</p><p className="mt-0.5 text-[11px] text-slate-500">Clear, specific, useful</p></div></div>
        </div>
      </div>
    </section>

    <section id="features" className="border-y border-slate-200 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-700">A complete preparation loop</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Practice with a plan, not just another question bank.</h2><p className="mt-4 text-base leading-7 text-slate-600">Move from understanding your profile to practising under pressure and making measurable progress.</p></div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map(({ icon: Icon, title, copy }) => <article key={title} className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-900/5"><div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700 transition-colors group-hover:bg-blue-700 group-hover:text-white"><Icon size={20} /></div><h3 className="mt-5 text-base font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p></article>)}</div>
      </div>
    </section>

    <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
        <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-700">How it works</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">A simple rhythm for steady progress.</h2><p className="mt-4 text-sm leading-7 text-slate-600">Your preparation stays organised across sessions, so every practice round can build on the last.</p><Link href="/register" className="mt-7 inline-flex items-center text-sm font-semibold text-blue-700 hover:text-blue-900">Create your account <ChevronRight size={17} /></Link></div>
        <div className="space-y-3">{steps.map((step) => <div key={step.number} className="flex gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><span className="pt-0.5 font-mono text-xs font-semibold tracking-wider text-blue-700">{step.number}</span><div><h3 className="text-base font-semibold">{step.title}</h3><p className="mt-1.5 text-sm leading-6 text-slate-600">{step.copy}</p></div></div>)}</div>
      </div>
    </section>

    <section className="px-4 pb-16 sm:px-6 lg:px-8"><div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-[1.75rem] bg-[#111b35] p-7 text-white sm:p-10 md:flex-row md:items-center"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-cyan-300">Your next step</p><h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Make preparation a little more deliberate.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Start with one session. Leave with a clear idea of what to practise next.</p></div><Link href="/register"><Button className="h-12 shrink-0 rounded-xl bg-white px-5 font-semibold text-[#111b35] hover:bg-slate-100">Create free account <ArrowRight className="ml-2" size={16} /></Button></Link></div></section>

    <footer className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-7 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"><Link href="/" className="font-semibold text-slate-800">MockInterview</Link><p>Practice thoughtfully. Improve with every session.</p><span className="inline-flex items-center gap-1.5"><Users size={13} /> Built for learners and early-career professionals</span></div></footer>
  </main>;
}
