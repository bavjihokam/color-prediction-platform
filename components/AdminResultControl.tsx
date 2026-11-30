"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { EyeOff, Loader2, RotateCcw, Trophy } from "lucide-react";
import { adminSetResultAction } from "@/app/actions/admin";
import { ColorBadge, formatCoins } from "@/components/ui";
import type { Color, GameRound, Prediction, RoundBetSummary } from "@/lib/db/types";

const COLORS: Color[] = ["red", "green", "violet"];

export function AdminResultControl({
  round,
  predictions,
  summary,
  multipliers,
}: {
  round: GameRound;
  predictions: Prediction[];
  summary: RoundBetSummary;
  multipliers: Record<Color, number>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function setResult(color: Color | null) {
    setMessage(null);
    startTransition(async () => {
      const result = await adminSetResultAction(round._id, color);
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok) router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-brand-gold/25 bg-brand-gold/[0.05] p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-white">Round #{round.roundNo} — live bets</p>
          <p className="mt-0.5 text-[11px] text-white/40">
            {round.predictionCount} predictions · {formatCoins(round.totalPool)} coins pooled
          </p>
        </div>
        <span className="chip border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
          <EyeOff size={12} /> Hidden from players
        </span>
      </div>

      <p className="mb-3 text-[11px] leading-relaxed text-white/45">
        Set the winning colour before this round settles. The override is stored on the round
        and used at settlement — it is never broadcast to players early.
      </p>

      <div className="grid grid-cols-3 gap-2">
        {COLORS.map((color) => {
          const active = round.forcedResult === color;
          return (
            <button
              key={color}
              type="button"
              disabled={pending}
              onClick={() => setResult(color)}
              className={clsx(
                "rounded-xl border p-2.5 text-left transition",
                active
                  ? "border-white/50 bg-white/[0.12] ring-2 ring-white/20"
                  : "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07]",
              )}
            >
              <ColorBadge color={color} small />
              <p className="mt-1.5 font-mono text-sm font-bold text-white">
                {formatCoins(summary[color].amount)}
              </p>
              <p className="text-[10px] text-white/35">
                {summary[color].count} bet{summary[color].count === 1 ? "" : "s"} · {multipliers[color]}×
              </p>
              {active && (
                <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-brand-gold">
                  <Trophy size={10} /> Winner set
                </p>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {round.forcedResult ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => setResult(null)}
            className="btn-ghost px-3 py-2 text-xs"
          >
            <RotateCcw size={13} /> Clear override (use random draw)
          </button>
        ) : (
          <span className="text-[11px] text-white/35">
            No override — result will be cryptographically random.
          </span>
        )}
        {pending && <Loader2 size={14} className="animate-spin text-brand-violet" />}
      </div>

      {message && (
        <p className={clsx("mt-2 text-xs", message.ok ? "text-brand-green" : "text-brand-red")}>
          {message.text}
        </p>
      )}

      <div className="mt-3 overflow-x-auto rounded-lg border border-white/[0.06]">
        <table className="w-full min-w-[420px]">
          <thead className="bg-white/[0.02] text-[10px] uppercase tracking-wider text-white/35">
            <tr>
              <th className="px-3 py-2 text-left">Player</th>
              <th className="px-3 py-2 text-left">Colour</th>
              <th className="px-3 py-2 text-right">Bet</th>
              <th className="px-3 py-2 text-right">Potential</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {predictions.slice(0, 15).map((prediction) => (
              <tr key={prediction._id}>
                <td className="px-3 py-2 text-xs text-white/70">
                  <span className="block truncate font-semibold">{prediction.userName}</span>
                  <span className="block truncate text-[10px] text-white/30">{prediction.userEmail}</span>
                </td>
                <td className="px-3 py-2"><ColorBadge color={prediction.color} small /></td>
                <td className="px-3 py-2 text-right font-mono text-xs">{formatCoins(prediction.amount)}</td>
                <td className="px-3 py-2 text-right font-mono text-xs text-white/40">
                  {formatCoins(prediction.potentialWin)}
                </td>
              </tr>
            ))}
            {predictions.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-5 text-center text-xs text-white/30">
                  No bets placed yet in this round.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
