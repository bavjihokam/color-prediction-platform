import Link from "next/link";
import { Check, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Logo } from "@/components/ui";

export function AuthShell({
  title,
  subtitle,
  children,
  badge,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  badge?: string;
}) {
  return (
    <main className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-2 lg:px-8">
      <div className="pointer-events-none fixed left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-violet/20 blur-[120px]" />
      <section className="hidden lg:block">
        <Logo />
        <div className="mt-16 max-w-md">
          {badge && (
            <span className="chip mb-5 border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
              <Sparkles size={12} /> {badge}
            </span>
          )}
          <h1 className="text-5xl font-black leading-[1.08] tracking-tight text-white">
            Predict the colour.
            <br />
            <span className="gradient-text">Own the round.</span>
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-white/45">
            A lightning-fast virtual coin arena with 60-second rounds, live results and
            provably server-side draws. Pure demo fun — no real money involved.
          </p>
          <ul className="mt-9 space-y-4">
            {[
              { icon: Zap, text: "60-second rounds with real-time results" },
              { icon: ShieldCheck, text: "Server-side cryptographically secure draws" },
              { icon: Check, text: "Fair, transparent prediction history" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/65">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-violet/15 text-brand-violet">
                  <Icon size={15} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative w-full max-w-md justify-self-center lg:justify-self-end">
        <div className="glass rounded-3xl p-7 shadow-panel sm:p-9">
          <div className="mb-7">
            <div className="mb-5 lg:hidden"><Logo /></div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">{title}</h2>
            <p className="mt-1.5 text-sm text-white/40">{subtitle}</p>
          </div>
          {children}
        </div>
        <p className="mt-6 text-center text-[11px] leading-relaxed text-white/25">
          Virtual coins only. This is a demonstration game — no deposits, withdrawals,
          real-money betting or cash prizes are offered.
          <br />
          <Link href="/" className="hover:text-white/50">← Back to home</Link>
        </p>
      </section>
    </main>
  );
}
