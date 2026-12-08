"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";

const passwordRules = [
  { label: "10 characters", test: (value: string) => value.length >= 10 },
  { label: "Upper and lowercase letters", test: (value: string) => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { label: "A number and a symbol", test: (value: string) => /\d/.test(value) && /[^A-Za-z0-9]/.test(value) },
];

export default function RegisterPage() {
  const { register, isLoading } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [verificationUrl, setVerificationUrl] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const rules = useMemo(() => passwordRules.map((rule) => ({ ...rule, met: rule.test(password) })), [password]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setVerificationUrl("");
    try {
      const result = await register(name, email, password);
      setVerificationUrl(result.verificationUrl || "");
      setSubmitted(true);
    } catch (requestError) {
      const response = (requestError as { response?: { data?: { message?: string } } }).response?.data;
      setError(response?.message || "Unable to create your account. Please try again.");
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f5f7fb] px-4 py-10 sm:py-14">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_30px_90px_-48px_rgba(15,23,42,.3)] lg:grid-cols-[.95fr_1.05fr]">
        <aside className="relative hidden overflow-hidden bg-[#111b35] p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
          <Link href="/" className="relative inline-flex items-center gap-3 text-sm font-semibold tracking-tight">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-500"><ShieldCheck size={21} /></span>
            MockInterview
          </Link>
          <div className="relative max-w-sm space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[.22em] text-cyan-300">A better way to prepare</p>
            <h1 className="text-4xl font-semibold leading-tight">Turn practice into progress.</h1>
            <p className="text-sm leading-7 text-slate-300">Build a clear picture of your strengths, work on the gaps, and arrive ready to explain what you know.</p>
          </div>
          <p className="relative text-xs text-slate-400">One account. Your full preparation history.</p>
        </aside>

        <section className="p-6 sm:p-10 lg:p-14">
          <div className="mx-auto max-w-md">
            <div className="mb-8 lg:hidden">
              <Link href="/" className="inline-flex items-center gap-3 text-sm font-semibold text-slate-900"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white"><ShieldCheck size={21} /></span>MockInterview</Link>
            </div>
            {submitted ? (
              <div className="py-8">
                <div className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Check size={23} /></div>
                <p className="mb-2 text-sm font-semibold text-emerald-700">Account created</p>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Verify your email</h1>
                <p className="mt-3 text-sm leading-6 text-slate-500">We sent a verification link to <span className="font-medium text-slate-800">{email}</span>. Verify your address before signing in.</p>
                {verificationUrl && <a href={verificationUrl} className="mt-6 inline-flex h-11 items-center rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800">Open development verification link <ArrowRight className="ml-2" size={15} /></a>}
                <p className="mt-6 text-sm text-slate-500">Already verified? <Link href="/login" className="font-semibold text-blue-700">Sign in</Link></p>
              </div>
            ) : (
              <>
                <p className="mb-2 text-sm font-semibold text-blue-700">Create your account</p>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Start preparing with purpose.</h1>
                <p className="mt-2 text-sm leading-6 text-slate-500">Your account keeps your interviews, feedback, and readiness plan together.</p>
                {error && <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
                <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
                  <div className="space-y-2"><label htmlFor="name" className="text-sm font-medium text-slate-800">Full name</label><Input id="name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" className="h-12 rounded-xl border-slate-300 px-4" /></div>
                  <div className="space-y-2"><label htmlFor="email" className="text-sm font-medium text-slate-800">Email address</label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="h-12 rounded-xl border-slate-300 px-4" /></div>
                  <div className="space-y-2"><label htmlFor="password" className="text-sm font-medium text-slate-800">Create a strong password</label><Input id="password" type="password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 10 characters" className="h-12 rounded-xl border-slate-300 px-4" />
                    <ul className="grid gap-1 pt-1 text-xs sm:grid-cols-2">{rules.map((rule) => <li key={rule.label} className={rule.met ? "text-emerald-700" : "text-slate-400"}><span className="mr-1.5">{rule.met ? "✓" : "·"}</span>{rule.label}</li>)}</ul>
                  </div>
                  <Button type="submit" disabled={isLoading || !rules.every((rule) => rule.met)} className="h-12 w-full rounded-xl bg-blue-700 text-white hover:bg-blue-800">{isLoading ? "Creating account…" : <>Create account <ArrowRight className="ml-2" size={16} /></>}</Button>
                </form>
                <p className="mt-7 text-center text-sm text-slate-500">Already registered? <Link href="/login" className="font-semibold text-blue-700">Sign in</Link></p>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
