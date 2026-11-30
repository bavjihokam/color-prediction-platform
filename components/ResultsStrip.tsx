import clsx from "clsx";
import { colorStyle, formatDate } from "@/components/ui";
import type { GameRound } from "@/lib/db/types";

export function ResultsStrip({ rounds, limit = 18 }: { rounds: GameRound[]; limit?: number }) {
  const items = rounds.slice(0, limit);
  if (items.length === 0) {
    return <p className="text-xs text-white/30">No results yet — the first round is running now.</p>;
  }
  return (
    <div className="flex gap-2 overflow-x-auto pb-2">
      {items.map((round) => {
        const style = round.result ? colorStyle(round.result) : null;
        return (
          <div
            key={round._id}
            title={`Round #${round.roundNo} · ${formatDate(round.settledAt ?? round.createdAt)}`}
            className="flex shrink-0 flex-col items-center gap-1.5"
          >
            <span
              className={clsx(
                "grid h-9 w-9 place-items-center rounded-full border text-[10px] font-bold",
                style ? "border-white/15" : "border-white/10 bg-white/5 text-white/30",
              )}
              style={style ? { background: `${style.hex}22`, color: style.hex } : undefined}
            >
              {round.result ? round.result.slice(0, 2).toUpperCase() : "—"}
            </span>
            <span className="font-mono text-[9px] text-white/25">#{round.roundNo}</span>
          </div>
        );
      })}
    </div>
  );
}
