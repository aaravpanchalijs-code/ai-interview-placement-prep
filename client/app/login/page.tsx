"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [verificationUrl, setVerificationUrl] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setVerificationUrl("");
    try {
      await login(email, password);
    } catch (requestError) {
      const response = (requestError as { response?: { data?: { message?: string; verificationUrl?: string } } }).response?.data;
      setError(response?.message || "Unable to sign in. Check your connection and try again.");
      if (response?.verificationUrl) setVerificationUrl(response.verificationUrl);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f5f7fb] px-4 py-12 sm:py-16">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_30px_90px_-48px_rgba(15,23,42,.3)] lg:grid-cols-[.95fr_1.05fr]">
        <aside className="relative hidden overflow-hidden bg-[#111b35] p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-3 text-sm font-semibold tracking-tight">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-500"><ShieldCheck size={21} /></span>
              MockInterview
            </Link>
          </div>
          <div className="relative max-w-sm space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">Preparation with purpose</p>
            <h1 className="text-4xl font-semibold leading-tight">Build confidence one interview at a time.</h1>
            <p className="text-sm leading-7 text-slate-300">Practice in your domain, get useful feedback, and see your progress in one place.</p>
          </div>
          <p className="relative text-xs text-slate-400">A focused space for your next opportunity.</p>
        </aside>

        <section className="p-6 sm:p-10 lg:p-14">
          <div className="mx-auto max-w-md">
            <div className="mb-9 lg:hidden">
              <Link href="/" className="inline-flex items-center gap-3 text-sm font-semibold text-slate-900">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white"><ShieldCheck size={21} /></span>
                MockInterview
              </Link>
            </div>
            <p className="mb-2 text-sm font-semibold text-blue-700">Welcome back</p>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-950">Sign in to continue</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Your practice history and recommendations are waiting for you.</p>

            {error && <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
            {verificationUrl && <a className="mt-3 inline-flex text-sm font-semibold text-blue-700 underline" href={verificationUrl}>Open your email verification link</a>}

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-800" htmlFor="email">Email address</label>
                <Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="h-12 rounded-xl border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-medium text-slate-800" htmlFor="password">Password</label>
                  <Link href="/forgot-password" className="text-xs font-semibold text-blue-700 hover:text-blue-900">Forgot password?</Link>
                </div>
                <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" className="h-12 rounded-xl border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400" />
              </div>
              <Button type="submit" disabled={isLoading} className="h-12 w-full rounded-xl bg-blue-700 text-white hover:bg-blue-800">
                {isLoading ? "Signing in…" : <>Sign in <ArrowRight className="ml-2" size={16} /></>}
              </Button>
            </form>
            <p className="mt-7 text-center text-sm text-slate-500">New to MockInterview? <Link href="/register" className="font-semibold text-blue-700 hover:text-blue-900">Create an account</Link></p>
            <p className="mt-10 flex items-center justify-center gap-2 text-xs text-slate-400"><ShieldCheck size={14} /> Your account is protected with encrypted credentials.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
