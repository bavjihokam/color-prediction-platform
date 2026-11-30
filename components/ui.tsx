import Link from "next/link";
import clsx from "clsx";
import { Activity, ArrowUpRight, Wallet } from "lucide-react";
import type { Color } from "@/lib/db/types";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5 no-underline">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-violet via-[#7c3aed] to-brand-red shadow-glow">
        <span className="absolute inset-[3px] rounded-[9px] bg-ink-950/30" />
        <span className="relative text-sm font-black tracking-tighter text-white">CP</span>
      </span>
      {!compact && (
        <span className="text-lg font-extrabold tracking-tight text-white">
          Color<span className="gradient-text">Play</span>
        </span>
      )}
    </Link>
  );
}

export function Card({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx("panel p-4 sm:p-5", className)} {...props}>
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-sm font-bold uppercase tracking-widest text-white/85">{title}</h2>
        {subtitle && <p className="mt-1 text-xs text-white/40">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  tone = "violet",
  hint,
}: {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  tone?: "violet" | "green" | "red" | "gold" | "cyan";
  hint?: string;
}) {
  const tones: Record<string, string> = {
    violet: "from-brand-violet/25 to-transparent text-brand-violet",
    green: "from-brand-green/25 to-transparent text-brand-green",
    red: "from-brand-red/25 to-transparent text-brand-red",
    gold: "from-brand-gold/25 to-transparent text-brand-gold",
    cyan: "from-brand-cyan/25 to-transparent text-brand-cyan",
  };
  return (
    <Card className="relative overflow-hidden">
      <div className={clsx("absolute inset-0 bg-gradient-to-br opacity-70", tones[tone])} />
      <div className="relative flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-white/45 sm:text-[11px]">{label}</p>
          <p className="mt-2 truncate text-xl font-extrabold tracking-tight text-white sm:text-2xl">{value}</p>
          {hint && <p className="mt-1 truncate text-[10px] text-white/40 sm:text-[11px]">{hint}</p>}
        </div>
        <span className={clsx("grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/[0.06] sm:h-9 sm:w-9", tones[tone].split(" ").pop())}>
          {icon ?? <Activity size={17} />}
        </span>
      </div>
    </Card>
  );
}

const colorStyles: Record<Color, { bg: string; text: string; border: string; hex: string }> = {
  red: { bg: "bg-brand-red/15", text: "text-brand-red", border: "border-brand-red/30", hex: "#ff3b5c" },
  green: { bg: "bg-brand-green/15", text: "text-brand-green", border: "border-brand-green/30", hex: "#16d39a" },
  violet: { bg: "bg-brand-violet/15", text: "text-brand-violet", border: "border-brand-violet/30", hex: "#9b5cff" },
};

export function colorStyle(color: Color) {
  return colorStyles[color];
}

export function ColorBadge({ color, small = false }: { color: Color; small?: boolean }) {
  const style = colorStyles[color];
  return (
    <span
      className={clsx(
        "chip border capitalize",
        style.bg,
        style.text,
        style.border,
        small && "px-2 py-0.5 text-[10px]",
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: style.hex }} />
      {color}
    </span>
  );
}

export function ResultDot({ color }: { color: Color | null }) {
  if (!color) return <span className="text-white/30">—</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className="h-2.5 w-2.5 rounded-full ring-4 ring-white/5"
        style={{ background: colorStyle(color).hex }}
      />
      <span className={clsx("font-semibold capitalize", colorStyle(color).text)}>{color}</span>
    </span>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="grid place-items-center px-4 py-12 text-center">
      <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-white/5 text-white/35">
        <Wallet size={20} />
      </span>
      <p className="text-sm font-semibold text-white/70">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-xs text-white/35">{hint}</p>}
    </div>
  );
}

export function formatCoins(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

export function formatDate(timestamp: number, withTime = true): string {
  return new Date(timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function timeAgo(timestamp: number): string {
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-violet transition hover:text-white"
    >
      {label} <ArrowUpRight size={13} />
    </Link>
  );
}
