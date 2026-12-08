"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import axiosInstance from "@/lib/axios";

function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setMessage("");
    if (password !== confirmation) { setError("The passwords do not match."); return; }
    setLoading(true);
    try {
      const { data } = await axiosInstance.post("/api/auth/reset-password", { token, password });
      setMessage(data.message);
    } catch (requestError) {
      setError((requestError as { response?: { data?: { message?: string } } }).response?.data?.message || "This reset link may have expired.");
    } finally { setLoading(false); }
  };

  return <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-10">
    <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft size={16} /> Back to sign in</Link>
    <div className="mt-8 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-700">{message ? <Check size={23} /> : <LockKeyhole size={23} />}</div>
    <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">Choose a new password</h1>
    <p className="mt-2 text-sm leading-6 text-slate-500">Use at least 10 characters with uppercase and lowercase letters, a number, and a symbol.</p>
    {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {message ? <div className="mt-6 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{message} <Link href="/login" className="font-semibold underline">Sign in</Link></div> : <form onSubmit={submit} className="mt-7 space-y-4"><div className="space-y-2"><label htmlFor="password" className="text-sm font-medium text-slate-800">New password</label><Input id="password" type="password" autoComplete="new-password" required minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 rounded-xl border-slate-300 px-4" /></div><div className="space-y-2"><label htmlFor="confirm" className="text-sm font-medium text-slate-800">Confirm password</label><Input id="confirm" type="password" autoComplete="new-password" required minLength={10} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="h-12 rounded-xl border-slate-300 px-4" /></div><Button disabled={loading || !token} className="h-12 w-full rounded-xl bg-blue-700 text-white hover:bg-blue-800">{loading ? "Updating…" : "Update password"}</Button></form>}
  </section>;
}

export default function ResetPasswordPage() {
  return <main className="min-h-[calc(100vh-4rem)] bg-[#f5f7fb] px-4 py-16"><Suspense fallback={<div className="mx-auto max-w-lg rounded-3xl bg-white p-10">Loading reset form…</div>}><ResetForm /></Suspense></main>;
}
