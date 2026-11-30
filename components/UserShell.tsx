"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Coins, Gamepad2, History, House, LogOut, QrCode, Trophy, UserRound, Wifi, WifiOff } from "lucide-react";
import { Logo, formatCoins } from "@/components/ui";
import { useSocket } from "@/components/SocketProvider";
import { logoutAction } from "@/app/actions/auth";

const navItems = [
  { href: "/dashboard", label: "Home", icon: House },
  { href: "/game", label: "Game", icon: Gamepad2 },
  { href: "/history", label: "History", icon: History },
  { href: "/wallet", label: "Wallet", icon: Coins },
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/payment-products", label: "Buy coins (demo)", icon: QrCode },
];

export function UserShell({
  children,
  name,
  coins,
}: {
  children: React.ReactNode;
  name: string;
  coins: number;
}) {
  const pathname = usePathname();
  const { connected } = useSocket();

  return (
    <div className="min-h-screen pb-24 lg:pb-0">
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <Link
              href="/buy-coins"
              className="grid h-9 w-9 place-items-center rounded-xl border border-brand-gold/25 bg-brand-gold/10 text-brand-gold transition hover:bg-brand-gold/20"
              title="Buy coins (demo)"
            >
              <QrCode size={16} />
            </Link>
            <Link
              href="/leaderboard"
              className="hidden h-9 w-9 place-items-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/55 transition hover:text-white sm:grid"
              title="Leaderboard"
            >
              <Trophy size={16} />
            </Link>
            <Link
              href="/wallet"
              className="flex items-center gap-2 rounded-xl border border-brand-gold/20 bg-brand-gold/10 px-3 py-2"
              title="Wallet"
            >
              <Coins size={15} className="text-brand-gold" />
              <span className="font-mono text-sm font-bold text-brand-gold">{formatCoins(coins)}</span>
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/50 transition hover:text-brand-red"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto min-w-0 max-w-5xl px-3 py-6 sm:px-6 sm:py-8">{children}</main>

      <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-40 px-3 pb-3 pb-safe lg:hidden">
        <nav className="pointer-events-auto mx-auto flex max-w-md items-center justify-around rounded-2xl border border-white/10 bg-ink-900/95 px-2 py-2 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href === "/dashboard" && pathname === "/");
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "relative flex min-w-[56px] flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition",
                  active ? "text-brand-violet" : "text-white/40 hover:text-white/75",
                )}
              >
                {active && <span className="absolute -top-0.5 h-0.5 w-7 rounded-full bg-brand-violet" />}
                <Icon size={19} strokeWidth={active ? 2.4 : 1.8} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      <aside className="fixed right-4 top-20 z-30 hidden items-center gap-1.5 rounded-full border border-white/[0.07] bg-ink-900/70 px-3 py-1.5 text-[10px] text-white/40 lg:flex">
        {connected ? <Wifi size={12} className="text-brand-green" /> : <WifiOff size={12} className="text-brand-red" />}
        {connected ? "Live" : "Offline"}
      </aside>
    </div>
  );
}
