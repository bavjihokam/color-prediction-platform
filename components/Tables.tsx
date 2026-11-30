import clsx from "clsx";
import {
  ColorBadge,
  EmptyState,
  ResultDot,
  formatCoins,
  formatDate,
} from "@/components/ui";
import type { GameRound, Prediction, Transaction } from "@/lib/db/types";

const statusStyles: Record<string, string> = {
  pending: "border-brand-gold/30 bg-brand-gold/10 text-brand-gold",
  won: "border-brand-green/30 bg-brand-green/10 text-brand-green",
  lost: "border-brand-red/30 bg-brand-red/10 text-brand-red",
};

export function PredictionTable({
  predictions,
  showUser = false,
}: {
  predictions: Prediction[];
  showUser?: boolean;
}) {
  if (!predictions.length) return <EmptyState title="No predictions yet" hint="Place your first prediction to see it here." />;
  return (
    <div className="table-wrap">
      <table className="w-full">
        <thead className="border-b border-white/[0.06] bg-white/[0.02]">
          <tr>
            <th className="th">Round</th>
            {showUser && <th className="th">Player</th>}
            <th className="th">Colour</th>
            <th className="th">Amount</th>
            <th className="th hidden sm:table-cell">Potential</th>
            <th className="th">Status</th>
            <th className="th">Time</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04]">
          {predictions.map((prediction) => (
            <tr key={prediction._id} className="tr-hover">
              <td className="td font-mono text-white/85">#{prediction.roundNo}</td>
              {showUser && <td className="td">{prediction.userName}</td>}
              <td className="td"><ColorBadge color={prediction.color} /></td>
              <td className="td font-mono">{formatCoins(prediction.amount)}</td>
              <td className="td hidden font-mono text-white/45 sm:table-cell">{formatCoins(prediction.potentialWin)}</td>
              <td className="td">
                <span className={clsx("chip capitalize border", statusStyles[prediction.status])}>
                  {prediction.status === "won" && `+${formatCoins(prediction.payout)}`}
                  {prediction.status !== "won" && prediction.status}
                </span>
              </td>
              <td className="td text-white/40">{formatDate(prediction.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const txIcons: Record<string, string> = {
  welcome_bonus: "🎁",
  daily_bonus: "📅",
  prediction_debit: "🎯",
  prediction_win: "🏆",
  admin_adjustment: "⚙️",
  refund: "↩️",
};

export function TransactionTable({
  transactions,
  showUser = false,
}: {
  transactions: Transaction[];
  showUser?: boolean;
}) {
  if (!transactions.length) return <EmptyState title="No transactions yet" hint="Your coin activity will appear here." />;
  return (
    <div className="table-wrap">
      <table className="w-full">
        <thead className="border-b border-white/[0.06] bg-white/[0.02]">
          <tr>
            <th className="th">Activity</th>
            {showUser && <th className="th">User</th>}
            <th className="th">Amount</th>
            <th className="th hidden sm:table-cell">Balance</th>
            <th className="th">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04]">
          {transactions.map((tx) => (
            <tr key={tx._id} className="tr-hover">
              <td className="td">
                <span className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/[0.05] text-sm">{txIcons[tx.type] ?? "•"}</span>
                  <span className="max-w-[220px] truncate text-white/70">{tx.description}</span>
                </span>
              </td>
              {showUser && <td className="td">{tx.userEmail ?? "—"}</td>}
              <td className={clsx("td font-mono font-bold", tx.amount >= 0 ? "text-brand-green" : "text-brand-red")}>
                {tx.amount >= 0 ? "+" : ""}{formatCoins(tx.amount)}
              </td>
              <td className="td hidden font-mono text-white/45 sm:table-cell">{formatCoins(tx.balanceAfter)}</td>
              <td className="td text-white/40">{formatDate(tx.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RoundTable({ rounds }: { rounds: GameRound[] }) {
  if (!rounds.length) return <EmptyState title="No rounds yet" />;
  return (
    <div className="table-wrap">
      <table className="w-full">
        <thead className="border-b border-white/[0.06] bg-white/[0.02]">
          <tr>
            <th className="th">Round</th>
            <th className="th">Result</th>
            <th className="th">Pool</th>
            <th className="th hidden sm:table-cell">Predictions</th>
            <th className="th hidden sm:table-cell">Winners</th>
            <th className="th">Status</th>
            <th className="th">Settled</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04]">
          {rounds.map((round) => (
            <tr key={round._id} className="tr-hover">
              <td className="td font-mono text-white/85">#{round.roundNo}</td>
              <td className="td"><ResultDot color={round.result} /></td>
              <td className="td font-mono">{formatCoins(round.totalPool)}</td>
              <td className="td hidden font-mono sm:table-cell">{round.predictionCount}</td>
              <td className="td hidden font-mono text-brand-green sm:table-cell">{round.winnerCount}</td>
              <td className="td">
                <span className={clsx("chip border capitalize", round.status === "settled" ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : round.status === "betting" ? "border-brand-gold/30 bg-brand-gold/10 text-brand-gold" : "border-brand-violet/30 bg-brand-violet/10 text-brand-violet")}>
                  {round.status}
                </span>
              </td>
              <td className="td text-white/40">{round.settledAt ? formatDate(round.settledAt) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
