"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import axiosInstance from "@/lib/axios";

function VerificationContent() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Checking your verification link…");
  const [email, setEmail] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const [verificationUrl, setVerificationUrl] = useState("");

  useEffect(() => {
    if (!token) { setStatus("error"); setMessage("This verification link is missing its token."); return; }
    let active = true;
    axiosInstance.post("/api/auth/verify-email", { token })
      .then(({ data }) => { if (active) { setStatus("success"); setMessage(data.message); } })
      .catch((error: { response?: { data?: { message?: string } } }) => { if (active) { setStatus("error"); setMessage(error.response?.data?.message || "Could not verify this link."); } });
    return () => { active = false; };
  }, [token]);

  const resend = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setResendMessage("");
    try {
      const { data } = await axiosInstance.post("/api/auth/resend-verification", { email });
      setResendMessage(data.message); setVerificationUrl(data.verificationUrl || "");
    } catch { setResendMessage("Could not send a new verification link."); }
  };

  return <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-10">
    <div className={`grid h-12 w-12 place-items-center rounded-2xl ${status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"}`}>{status === "success" ? <Check size={23} /> : <MailCheck size={23} />}</div>
    <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">{status === "success" ? "Email verified" : "Verify your email"}</h1>
    <p role={status === "error" ? "alert" : undefined} className={`mt-3 text-sm leading-6 ${status === "error" ? "text-rose-700" : "text-slate-500"}`}>{message}</p>
    {status === "success" ? <Link href="/login" className="mt-7 inline-flex h-11 items-center rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800">Continue to sign in</Link> : <form onSubmit={resend} className="mt-7 space-y-3"><label htmlFor="email" className="text-sm font-medium text-slate-800">Send a fresh link</label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="h-12 rounded-xl border-slate-300 px-4" /><Button className="h-11 w-full rounded-xl bg-blue-700 text-white hover:bg-blue-800">Resend verification email</Button>{resendMessage && <p className="text-sm text-slate-600">{resendMessage}</p>}{verificationUrl && <a href={verificationUrl} className="text-sm font-semibold text-blue-700 underline">Open local verification link</a>}</form>}
  </section>;
}

export default function VerifyEmailPage() {
  return <main className="min-h-[calc(100vh-4rem)] bg-[#f5f7fb] px-4 py-16"><Suspense fallback={<div className="mx-auto max-w-lg rounded-3xl bg-white p-10">Loading verification…</div>}><VerificationContent /></Suspense></main>;
}
