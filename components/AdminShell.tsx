"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  Activity,
  Coins,
  Cog,
  Gamepad2,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Users,
  CreditCard,
  RefreshCcw,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { logoutAction } from "@/app/actions/auth";
import { useSocket } from "@/components/SocketProvider";

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/rounds", label: "Rounds", icon: Gamepad2 },
  { href: "/admin/transactions", label: "Transactions", icon: Coins },
  { href: "/admin/orders", label: "Demo orders", icon: ShoppingBag },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: RefreshCcw },
  { href: "/admin/coin-requests", label: "Coin requests", icon: Coins },
  { href: "/admin/config", label: "Configuration", icon: Cog },
  { href: "/admin/logs", label: "Activity logs", icon: ScrollText },
];

export function AdminShell({
  children,
  name,
  email,
}: {
  children: React.ReactNode;
  name: string;
  email: string;
}) {
  const pathname = usePathname();
  const { connected } = useSocket();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="border-b border-white/[0.06] bg-ink-950/60 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5">
          <Logo />
          <span className="chip border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
            <ShieldCheck size={12} /> Admin
          </span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:mt-4 lg:flex-1 lg:flex-col lg:overflow-visible lg:px-3">
          {nav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-brand-violet/15 text-brand-violet"
                    : "text-white/45 hover:bg-white/[0.04] hover:text-white",
                )}
              >
                <Icon size={17} />
                <span className="hidden lg:inline">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="hidden border-t border-white/[0.06] p-4 lg:block">
          <div className="mb-3 flex items-center gap-2 text-[11px] text-white/35">
            <span className={clsx("h-1.5 w-1.5 rounded-full", connected ? "bg-brand-green" : "bg-brand-red")} />
            {connected ? "Real-time connected" : "Connecting…"}
          </div>
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-violet to-brand-red text-xs font-bold text-white">
              {name.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{name}</p>
              <p className="truncate text-[10px] text-white/35">{email}</p>
            </div>
            <form action={logoutAction}>
              <button type="submit" title="Sign out" className="grid h-8 w-8 place-items-center rounded-lg text-white/40 hover:bg-white/5 hover:text-brand-red">
                <LogOut size={15} />
              </button>
            </form>
          </div>
          <Link href="/dashboard" className="mt-3 block text-center text-[11px] text-white/30 hover:text-white/60">
            ← Player app
          </Link>
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3 lg:hidden">
          <span className="truncate text-xs text-white/50">{name}</span>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="text-xs text-white/40">Player app</Link>
            <form action={logoutAction}>
              <button type="submit" className="text-white/40"><LogOut size={15} /></button>
            </form>
          </div>
        </div>
      </aside>

      <main className="mx-auto w-full min-w-0 max-w-7xl px-3 py-6 sm:px-6 sm:py-8">
        <div className="mb-5 flex items-center gap-2 text-[11px] text-white/30 lg:hidden">
          <Activity size={13} /> Admin control panel
        </div>
        {children}
      </main>
    </div>
  );
}
