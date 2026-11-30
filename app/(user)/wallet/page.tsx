import Link from "next/link";
import { Coins, Gift, QrCode, TrendingDown, TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getWalletSummary } from "@/lib/services/wallet-service";
import { getSettings } from "@/lib/db";
import { WalletChart } from "@/components/Charts";
import { DailyBonus } from "@/components/DailyBonus";
import { TransactionTable } from "@/components/Tables";
import { Card, SectionHeader, StatCard, formatCoins } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coin wallet" };

export default async function WalletPage() {
  const user = await requireUser();
  const [wallet, settings] = await Promise.all([getWalletSummary(user._id), getSettings()]);
  const claimedToday = (user.lastDailyBonusAt ?? 0) >= new Date().setUTCHours(0, 0, 0, 0);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Virtual wallet</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Coin wallet</h1>
        <p className="mt-1 text-sm text-white/40">All balances are virtual coins with no cash value.</p>
      </header>

      <Card className="relative overflow-hidden border-brand-gold/20 bg-gradient-to-br from-brand-gold/[0.10] to-transparent">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-gold/70">Available balance</p>
        <p className="mt-2 flex items-baseline gap-2 font-mono text-4xl font-black text-white sm:text-5xl">
          {formatCoins(wallet.coins)} <span className="text-sm font-medium text-white/35">coins</span>
        </p>
        <p className="mt-3 text-xs text-white/35">Earned through gameplay and daily rewards — not redeemable for money.</p>
        <Link href="/buy-coins" className="btn-ghost mt-4 border-brand-gold/25 bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/15">
          <QrCode size={15} /> Buy coins with demo QR
        </Link>
      </Card>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-4">
        <StatCard label="Total won" value={formatCoins(wallet.totalWon)} icon={<TrendingUp size={17} />} tone="green" />
        <StatCard label="Total wagered" value={formatCoins(wallet.totalWagered)} icon={<TrendingDown size={17} />} tone="red" />
        <StatCard label="Wins" value={wallet.wins} icon={<Coins size={17} />} tone="violet" />
        <StatCard label="Losses" value={wallet.losses} icon={<Gift size={17} />} tone="cyan" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <SectionHeader title="7-day coin flow" subtitle="Won vs wagered" />
          <WalletChart series={wallet.series} />
        </Card>
        <Card>
          <SectionHeader title="Daily check-in" subtitle="Free virtual coins" />
          <DailyBonus claimedToday={claimedToday} amount={settings.dailyBonus} />
          <p className="mt-4 text-[11px] leading-relaxed text-white/35">
            Claim once every 24 hours (UTC). Bonus coins are added instantly to your virtual wallet and recorded below.
          </p>
        </Card>
      </div>

      <Card>
        <SectionHeader title="Transactions" subtitle="Complete coin ledger" />
        <TransactionTable transactions={wallet.transactions} />
      </Card>
    </div>
  );
}
