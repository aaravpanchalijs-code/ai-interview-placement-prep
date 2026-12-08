"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import axiosInstance from "@/lib/axios";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [resetUrl, setResetUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setMessage(""); setLoading(true);
    try {
      const { data } = await axiosInstance.post("/api/auth/forgot-password", { email });
      setMessage(data.message); setResetUrl(data.resetUrl || "");
    } catch (requestError) {
      setError((requestError as { response?: { data?: { message?: string } } }).response?.data?.message || "Could not send reset instructions.");
    } finally { setLoading(false); }
  };

  return <main className="min-h-[calc(100vh-4rem)] bg-[#f5f7fb] px-4 py-16"><section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-10">
    <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft size={16} /> Back to sign in</Link>
    <div className="mt-8 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-700"><MailCheck size={23} /></div>
    <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">Reset your password</h1>
    <p className="mt-2 text-sm leading-6 text-slate-500">Enter the email address on your account. We’ll send a time-limited reset link if it exists.</p>
    {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {message && <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900"><p>{message}</p>{resetUrl && <Link href={resetUrl} className="mt-2 inline-block font-semibold underline">Open local reset link</Link>}</div>}
    <form onSubmit={submit} className="mt-7 space-y-4"><div className="space-y-2"><label htmlFor="email" className="text-sm font-medium text-slate-800">Email address</label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="h-12 rounded-xl border-slate-300 px-4" /></div><Button disabled={loading} className="h-12 w-full rounded-xl bg-blue-700 text-white hover:bg-blue-800">{loading ? "Sending…" : "Send reset link"}</Button></form>
  </section></main>;
}
