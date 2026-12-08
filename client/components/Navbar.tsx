"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, BriefcaseBusiness, ChevronDown, CircleUserRound, Menu, ShieldCheck, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const mainLinks = [
  { href: "/dashboard", label: "Overview", icon: BarChart3 },
  { href: "/challenges", label: "Challenges", icon: Trophy },
];

export function Navbar() {
  const pathname = usePathname();
  const { isLoggedIn, user, logout, isLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const links = isLoggedIn ? [
    ...mainLinks,
    ...(user?.role === "mentor" || user?.role === "admin" ? [{ href: "/mentor", label: "Mentor review", icon: BriefcaseBusiness }] : []),
    ...(user?.role === "admin" ? [{ href: "/admin", label: "Administration", icon: ShieldCheck }] : []),
  ] : [
    { href: "/#features", label: "Platform", icon: BarChart3 },
    { href: "/#how-it-works", label: "How it works", icon: BriefcaseBusiness },
  ];
  const isActive = (href: string) => pathname === href;

  return <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
    <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
      <Link href="/" className="inline-flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-700 text-white shadow-sm"><ShieldCheck size={18} /></span>
        <span><span className="block text-sm font-bold tracking-tight text-slate-950">MockInterview</span><span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[.18em] text-slate-400">Career practice</span></span>
      </Link>

      <div className="hidden items-center gap-1 md:flex">
        {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive(href) ? "bg-blue-50 text-blue-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}><Icon size={16} />{label}</Link>)}
      </div>

      <div className="hidden items-center gap-2 md:flex">
        {isLoggedIn && user ? <>
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3"><span className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-600"><CircleUserRound size={16} /></span><span className="max-w-28 truncate text-xs font-semibold text-slate-700">{user.name.split(" ")[0]}</span><ChevronDown size={13} className="text-slate-400" /></div>
          <Button variant="outline" size="sm" onClick={logout} className="rounded-lg border-slate-300 text-slate-700 hover:bg-slate-50">Sign out</Button>
        </> : !isLoading && <>
          <Link href="/login"><Button variant="ghost" size="sm" className="rounded-lg text-slate-700">Sign in</Button></Link>
          <Link href="/register"><Button size="sm" className="rounded-lg bg-blue-700 text-white hover:bg-blue-800">Get started</Button></Link>
        </>}
      </div>

      <button aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((value) => !value)} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden">{mobileOpen ? <X size={20} /> : <Menu size={20} />}</button>
    </nav>

    {mobileOpen && <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden">
      <div className="mx-auto max-w-7xl space-y-1">{links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${isActive(href) ? "bg-blue-50 text-blue-800" : "text-slate-700 hover:bg-slate-50"}`}><Icon size={18} />{label}</Link>)}
        <div className="mt-3 border-t border-slate-100 pt-3">{isLoggedIn ? <Button variant="outline" onClick={logout} className="w-full rounded-xl">Sign out</Button> : <div className="grid grid-cols-2 gap-2"><Link href="/login" onClick={() => setMobileOpen(false)}><Button variant="outline" className="w-full rounded-xl">Sign in</Button></Link><Link href="/register" onClick={() => setMobileOpen(false)}><Button className="w-full rounded-xl bg-blue-700 text-white">Get started</Button></Link></div>}</div>
      </div>
    </div>}
  </header>;
}
