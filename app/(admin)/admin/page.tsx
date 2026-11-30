import Link from "next/link";
import { ArrowRight, Coins, Gamepad2, Target, Users, Wallet } from "lucide-react";
import { getAdminAnalytics } from "@/lib/services/admin-service";
import { AdminTrendChart, DistributionChart, RoundsBarChart } from "@/components/Charts";
import { RoundTable } from "@/components/Tables";
import { Card, ColorBadge, SectionHeader, StatCard, formatCoins, formatDate } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin overview" };

export default async function AdminDashboardPage() {
  const analytics = await getAdminAnalytics();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Control centre</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Platform overview</h1>
          <p className="mt-1 text-sm text-white/40">Live metrics across players, rounds and virtual coins.</p>
        </div>
        <Link href="/admin/config" className="btn-ghost text-xs">
          {analytics.settings.maintenanceMode ? "Maintenance on" : "Game is live"}
          <span className={analytics.settings.maintenanceMode ? "text-brand-red" : "text-brand-green"}>●</span>
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Registered players" value={formatCoins(analytics.totalUsers)} icon={<Users size={17} />} tone="violet" hint={`${analytics.activeUsers} active today`} />
        <StatCard label="Settled rounds" value={formatCoins(analytics.totalRounds)} icon={<Gamepad2 size={17} />} tone="cyan" />
        <StatCard label="Total pool" value={formatCoins(analytics.totalPool)} icon={<Coins size={17} />} tone="gold" hint="Virtual coins wagered" />
        <StatCard label="Net house flow" value={formatCoins(analytics.netFlow)} icon={<Wallet size={17} />} tone="green" hint="Pool minus payouts" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <SectionHeader title="Coin flow" subtitle="Last 14 days — pool vs payouts" />
          <AdminTrendChart chart={analytics.chart} />
        </Card>
        <Card>
          <SectionHeader title="Result distribution" subtitle="All settled rounds" />
          <DistributionChart distribution={analytics.distribution} />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.4fr]">
        <Card>
          <SectionHeader title="Round activity" subtitle="Rounds settled per day" />
          <RoundsBarChart chart={analytics.chart} />
        </Card>
        <Card>
          <SectionHeader
            title="Latest players"
            subtitle="Newest registrations"
            action={<Link href="/admin/users" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-violet hover:text-white">Manage <ArrowRight size={13} /></Link>}
          />
          <div className="space-y-2">
            {analytics.recentUsers.map((user) => (
              <div key={user._id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-violet/15 text-xs font-bold text-brand-violet">{user.avatar}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                  <p className="truncate text-[11px] text-white/35">{user.email}</p>
                </div>
                <span className="font-mono text-xs text-brand-gold">{formatCoins(user.coins)}</span>
              </div>
            ))}
            {analytics.recentUsers.length === 0 && <p className="py-6 text-center text-xs text-white/30">No players yet.</p>}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <SectionHeader title="Recent rounds" subtitle="Latest game activity" action={<Link href="/admin/rounds" className="text-[11px] font-semibold text-brand-violet hover:text-white">All rounds →</Link>} />
          <RoundTable rounds={analytics.recentRounds.slice(0, 8)} />
        </Card>
        <Card>
          <SectionHeader title="Game configuration" subtitle="Current engine settings" action={<Link href="/admin/config" className="text-[11px] font-semibold text-brand-violet hover:text-white">Edit</Link>} />
          <dl className="space-y-3 text-sm">
            {[
              ["Round duration", `${analytics.settings.roundDurationSec}s`],
              ["Min / max bet", `${formatCoins(analytics.settings.minBet)} / ${formatCoins(analytics.settings.maxBet)}`],
              ["Welcome bonus", `${formatCoins(analytics.settings.welcomeBonus)} coins`],
              ["Daily bonus", `${formatCoins(analytics.settings.dailyBonus)} coins`],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between border-b border-white/[0.05] pb-2.5">
                <dt className="text-white/40">{label}</dt>
                <dd className="font-mono font-semibold text-white">{value}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between">
              <dt className="text-white/40">Outcome weights</dt>
              <dd className="flex gap-1.5">
                <ColorBadge color="red" small /> {analytics.settings.probabilities.red}%
                <ColorBadge color="green" small /> {analytics.settings.probabilities.green}%
                <ColorBadge color="violet" small /> {analytics.settings.probabilities.violet}%
              </dd>
            </div>
          </dl>
          <p className="mt-4 flex items-center gap-1.5 text-[11px] text-white/30">
            <Target size={12} /> Updated {formatDate(analytics.settings.updatedAt)}
          </p>
        </Card>
      </div>
    </div>
  );
}
