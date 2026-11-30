import Link from "next/link";
import { Activity, ArrowRight, Coins, Gift, Target, Trophy } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/services/game-service";
import { GameBoard } from "@/components/GameBoard";
import { DailyBonus } from "@/components/DailyBonus";
import { ResultsStrip } from "@/components/ResultsStrip";
import { PredictionTable } from "@/components/Tables";
import { WalletChart } from "@/components/Charts";
import { Card, SectionHeader, StatCard, formatCoins } from "@/components/ui";
import { getWalletSummary } from "@/lib/services/wallet-service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const [data, wallet] = await Promise.all([
    getDashboardData(user._id),
    getWalletSummary(user._id),
  ]);
  const { activeRound, recentRounds, predictions, settings, winRate } = data;
  const myPrediction = activeRound
    ? predictions.find((prediction) => prediction.roundId === activeRound._id) ?? null
    : null;
  const claimedToday = (user.lastDailyBonusAt ?? 0) >= new Date().setUTCHours(0, 0, 0, 0);

  return (
    <div className="space-y-6">
      <header className="animate-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Player dashboard</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
          Hello, <span className="gradient-text">{user.name.split(" ")[0]}</span> 👋
        </h1>
        <p className="mt-1 text-sm text-white/40">Pick a colour and make your prediction count.</p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 animate-in delay-1 sm:gap-3 sm:grid-cols-4">
        <StatCard label="Coin balance" value={formatCoins(user.coins)} icon={<Coins size={17} />} tone="gold" hint="Virtual coins" />
        <StatCard label="Total won" value={formatCoins(user.totalWon)} icon={<Trophy size={17} />} tone="green" hint="All-time coins" />
        <StatCard label="Wins" value={user.wins} icon={<Target size={17} />} tone="violet" hint={`${winRate}% win rate`} />
        <StatCard label="Wagered" value={formatCoins(user.totalWagered)} icon={<Activity size={17} />} tone="cyan" hint="All-time coins" />
      </div>

      <div className="mobile-stack grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="animate-in delay-2">
          <GameBoard
            round={activeRound}
            coins={user.coins}
            minBet={settings.minBet}
            maxBet={settings.maxBet}
            multipliers={settings.multipliers}
            myPrediction={myPrediction}
            maintenance={settings.maintenanceMode}
          />
        </div>
        <div className="space-y-5 animate-in delay-3">
          <Card>
            <SectionHeader title="Daily rewards" subtitle="Free virtual coins, every day" />
            <DailyBonus claimedToday={claimedToday} amount={settings.dailyBonus} />
            <div className="mt-4 rounded-xl border border-white/[0.06] bg-ink-950/40 p-3">
              <div className="flex items-center gap-2 text-xs text-white/45">
                <Gift size={14} className="text-brand-gold" /> Welcome bonus received
              </div>
              <p className="mt-1 font-mono text-sm font-bold text-white">+{formatCoins(settings.welcomeBonus)} coins</p>
            </div>
          </Card>
          <Card>
            <SectionHeader title="Recent results" subtitle="Latest settled rounds" action={<Link href="/game" className="text-[11px] font-semibold text-brand-violet hover:text-white">View all →</Link>} />
            <ResultsStrip rounds={recentRounds} />
          </Card>
        </div>
      </div>

      <div className="mobile-stack grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <SectionHeader title="Your activity" subtitle="Last 7 days, virtual coins" />
          <WalletChart series={wallet.series} />
        </Card>
        <Card>
          <SectionHeader
            title="Your predictions"
            subtitle="Most recent predictions"
            action={<Link href="/history" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-violet hover:text-white">All history <ArrowRight size={13} /></Link>}
          />
          <PredictionTable predictions={predictions.slice(0, 5)} />
        </Card>
      </div>
    </div>
  );
}
