import { Crown, Medal, Trophy } from "lucide-react";
import clsx from "clsx";
import { requireUser } from "@/lib/auth";
import { getLeaderboard } from "@/lib/services/game-service";
import { Card, SectionHeader, formatCoins } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leaderboard" };

export default async function LeaderboardPage() {
  const user = await requireUser();
  const leaders = await getLeaderboard(20);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Community</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Leaderboard</h1>
        <p className="mt-1 text-sm text-white/40">Ranked by virtual coins won. Bragging rights only.</p>
      </header>

      <Card>
        <SectionHeader title="Top players" subtitle="All-time virtual coin winners" />
        {leaders.length === 0 ? (
          <p className="py-10 text-center text-sm text-white/35">No players on the board yet.</p>
        ) : (
          <div className="space-y-2">
            {leaders.map((entry) => (
              <div
                key={entry.id}
                className={clsx(
                  "flex items-center gap-3 rounded-xl border px-3 py-3",
                  entry.id === user._id
                    ? "border-brand-violet/40 bg-brand-violet/10"
                    : "border-white/[0.06] bg-white/[0.02]",
                )}
              >
                <span className={clsx("grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-black", entry.rank === 1 ? "bg-brand-gold/15 text-brand-gold" : entry.rank <= 3 ? "bg-white/10 text-white/70" : "bg-white/[0.04] text-white/40")}>
                  {entry.rank === 1 ? <Crown size={16} /> : entry.rank <= 3 ? <Medal size={15} /> : entry.rank}
                </span>
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-brand-violet/40 to-brand-red/30 text-sm font-bold text-white">
                  {entry.avatar}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{entry.name}</p>
                  <p className="text-[11px] text-white/35">{entry.wins} wins</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-brand-green">{formatCoins(entry.totalWon)}</p>
                  <p className="text-[10px] text-white/30">coins won</p>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-5 flex items-center gap-2 text-[11px] text-white/30">
          <Trophy size={13} className="text-brand-gold" /> Play rounds to climb the ranks. All rewards are virtual coins.
        </p>
      </Card>
    </div>
  );
}
