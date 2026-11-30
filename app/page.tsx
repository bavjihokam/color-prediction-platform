import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Clock3,
  Coins,
  Gamepad2,
  History,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { Logo, colorStyle } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import type { Color } from "@/lib/db/types";

export const dynamic = "force-dynamic";

const features = [
  { icon: Clock3, title: "60-second rounds", text: "Fast, fair rounds with a live countdown and instant settlement." },
  { icon: ShieldCheck, title: "Server-side draws", text: "Cryptographically secure results generated on the server — never by the client." },
  { icon: Coins, title: "Virtual coin wallet", text: "Start with free coins, track every debit and credit in your transaction ledger." },
  { icon: History, title: "Full history", text: "Every prediction and round result is stored and searchable forever." },
  { icon: Trophy, title: "Leaderboard", text: "Compete with other players on virtual coins — bragging rights only." },
  { icon: Smartphone, title: "Mobile-first", text: "A polished dark interface with bottom navigation, built for small screens." },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  const cta = user
    ? { href: user.role === "admin" ? "/admin" : "/dashboard", label: "Go to dashboard" }
    : { href: "/register", label: "Start playing free" };

  return (
    <main className="overflow-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link href="/leaderboard" className="hidden text-sm text-white/50 transition hover:text-white sm:block">
            Leaderboard
          </Link>
          <Link href={user ? (user.role === "admin" ? "/admin" : "/dashboard") : "/login"} className="btn-ghost px-3 py-2 sm:px-4">
            {user ? "Open app" : "Sign in"}
          </Link>
          {!user && <Link href="/register" className="btn-primary px-3 py-2 sm:px-4">Play free</Link>}
        </nav>
      </header>

      <section className="relative mx-auto max-w-6xl px-5 pb-16 pt-12 sm:pt-20 lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12">
        <div className="relative z-10">
          <span className="chip border border-brand-violet/30 bg-brand-violet/10 text-brand-violet">
            <Sparkles size={13} /> Virtual coin demo · No real money
          </span>
          <h1 className="mt-6 text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
            Pick a colour.
            <br />
            <span className="gradient-text">Beat the clock.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-white/50">
            ColorPlay is a premium colour-prediction arcade. Choose red, green or violet,
            watch the 60-second round resolve live, and climb the leaderboard using
            free virtual coins.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={cta.href} className="btn-primary px-6 py-3.5 text-base">
              {cta.label} <ArrowRight size={17} />
            </Link>
            <Link href="/admin/login" className="btn-ghost px-6 py-3.5 text-base">
              <LockKeyhole size={15} /> Admin portal
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-xs text-white/35">
            <span className="flex items-center gap-2"><Zap size={14} className="text-brand-gold" /> Instant results</span>
            <span className="flex items-center gap-2"><Gamepad2 size={14} className="text-brand-cyan" /> 3-colour game</span>
            <span className="flex items-center gap-2"><BarChart3 size={14} className="text-brand-green" /> Live analytics</span>
          </div>
        </div>

        <div className="relative mt-14 lg:mt-0">
          <div className="absolute inset-0 -z-10 rounded-full bg-brand-violet/20 blur-[100px]" />
          <div className="grid-bg panel relative overflow-hidden p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-white/40">Live round</p>
                <p className="text-lg font-bold text-white">Round #1,248</p>
              </div>
              <span className="chip border border-brand-green/30 bg-brand-green/10 text-brand-green">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-green" /> Betting open
              </span>
            </div>
            <div className="mb-6 grid grid-cols-3 gap-3">
              {(["red", "green", "violet"] as Color[]).map((color) => (
                <div
                  key={color}
                  className={`color-glow color-${color} animate-fade-up ${color === "green" ? "delay-2" : color === "violet" ? "delay-3" : "delay-1"} grid h-28 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.08] to-transparent sm:h-36`}
                >
                  <div className="text-center">
                    <span
                      className="mx-auto block h-10 w-10 rounded-full ring-4 ring-white/10 sm:h-12 sm:w-12"
                      style={{ background: colorStyle(color).hex }}
                    />
                    <span className="mt-3 block text-xs font-bold capitalize text-white/80">{color}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-ink-950/50 px-4 py-3">
              <span className="text-xs text-white/40">Round closes in</span>
              <span className="font-mono text-xl font-bold text-brand-gold">00:42</span>
            </div>
            <div className="mt-4 flex items-center gap-2 text-[11px] text-white/30">
              <ShieldCheck size={13} className="text-brand-green" /> Results generated server-side with cryptographic randomness
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-white/[0.06] bg-white/[0.015]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-5 py-8 sm:grid-cols-4">
          {[
            { value: "60s", label: "Round duration" },
            { value: "3", label: "Colour outcomes" },
            { value: "100%", label: "Server-side draws" },
            { value: "0", label: "Real money involved" },
          ].map(({ value, label }) => (
            <div key={label} className="px-4 text-center">
              <p className="text-2xl font-black text-white sm:text-3xl">{value}</p>
              <p className="mt-1 text-[11px] uppercase tracking-wider text-white/35">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-violet">Built for players</span>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">Everything you need to play</h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="panel p-6 transition hover:border-brand-violet/30">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-violet/15 text-brand-violet">
                <Icon size={18} />
              </span>
              <h3 className="mt-4 font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/40">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="panel grid-bg relative overflow-hidden p-8 text-center sm:p-14">
          <div className="absolute left-1/2 top-0 h-56 w-56 -translate-x-1/2 rounded-full bg-brand-violet/25 blur-[90px]" />
          <h2 className="relative text-3xl font-black text-white sm:text-4xl">Ready for your first round?</h2>
          <p className="relative mx-auto mt-3 max-w-md text-sm text-white/45">
            Create an account and receive free virtual coins instantly. No payment, no risk, just fun.
          </p>
          <Link href={cta.href} className="btn-primary relative mt-7 px-7 py-3.5">
            {cta.label} <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/[0.06] px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <Logo />
          <p className="max-w-xl text-[11px] leading-relaxed text-white/25">
            Demo application using virtual coins only. No real-money gambling, deposits,
            withdrawals or cash prizes. Use at your own discretion.
          </p>
          <Link href="/admin/login" className="text-xs text-white/35 hover:text-white">Admin</Link>
        </div>
      </footer>
    </main>
  );
}
