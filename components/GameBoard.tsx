"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Coins, Info, Loader2, LockKeyhole, TrendingUp, Zap } from "lucide-react";
import { placePredictionAction } from "@/app/actions/game";
import { colorStyle, formatCoins } from "@/components/ui";
import { useSocket } from "@/components/SocketProvider";
import type { Color, GameRound, Prediction } from "@/lib/db/types";

const COLORS: Color[] = ["red", "green", "violet"];

function useCountdown(endTime: number | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const remaining = Math.max(0, (endTime ?? now) - now);
  const seconds = Math.ceil(remaining / 1000);
  return {
    seconds,
    remaining,
    label: `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`,
  };
}

export function GameBoard({
  round,
  coins,
  minBet,
  maxBet,
  multipliers,
  myPrediction,
  maintenance,
}: {
  round: GameRound | null;
  coins: number;
  minBet: number;
  maxBet: number;
  multipliers: Record<Color, number>;
  myPrediction?: Prediction | null;
  maintenance?: boolean;
}) {
  const router = useRouter();
  const { connected, lastEvent } = useSocket();
  const [color, setColor] = useState<Color | null>(null);
  const [amount, setAmount] = useState(minBet);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const { seconds, remaining, label } = useCountdown(round?.endTime);

  const open = Boolean(round && round.status === "betting" && remaining > 0 && !maintenance);
  const progress = round ? Math.max(0, Math.min(100, (remaining / Math.max(1, round.endTime - round.startTime)) * 100)) : 0;
  const potentialWin = useMemo(
    () => (color ? Math.floor(amount * multipliers[color]) : 0),
    [amount, color, multipliers],
  );

  useEffect(() => {
    if (lastEvent === "round:new") {
      setColor(null);
      setMessage(null);
    }
  }, [lastEvent, round?._id]);

  function submit() {
    if (!round || !color) return;
    setMessage(null);
    startTransition(async () => {
      const result = await placePredictionAction({ roundId: round._id, color, amount });
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok) {
        setColor(null);
        router.refresh();
      }
    });
  }

  const disabled = !open || pending || !color || Boolean(myPrediction) || amount < minBet || amount > maxBet || amount > coins;

  return (
    <div className="panel game-board relative overflow-hidden p-5 sm:p-6">
      <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-violet/10 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-white/40">
            {round ? `Round #${round.roundNo}` : "Awaiting round"}
          </p>
          <p className="mt-1 text-xs text-white/35">
            {maintenance ? "Game is under maintenance" : open ? "Place your prediction before time runs out" : "Next round starts shortly"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={clsx("chip border", connected ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : "border-brand-red/30 bg-brand-red/10 text-brand-red")}>
            <span className={clsx("h-1.5 w-1.5 rounded-full", connected ? "animate-pulse bg-brand-green" : "bg-brand-red")} />
            {connected ? "Live" : "Offline"}
          </span>
          <span className={clsx("chip border font-mono", seconds <= 10 ? "border-brand-red/40 bg-brand-red/15 text-brand-red" : "border-brand-gold/30 bg-brand-gold/10 text-brand-gold")}>
            {round ? label : "--:--"}
          </span>
        </div>
      </div>

      <div className="relative mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={clsx("h-full rounded-full transition-[width] duration-200", seconds <= 10 ? "bg-brand-red" : "bg-gradient-to-r from-brand-violet to-brand-cyan")}
          style={{ width: `${open ? progress : 0}%` }}
        />
      </div>

      {round && (
        <div className="relative mt-4 flex items-center justify-between text-[11px] text-white/35">
          <span>Pool: <b className="font-mono text-white/60">{formatCoins(round.totalPool)}</b> coins</span>
          <span>Players: <b className="font-mono text-white/60">{round.predictionCount}</b></span>
        </div>
      )}

      <div className="relative mt-6 grid grid-cols-3 gap-2.5 sm:gap-4">
        {COLORS.map((item) => {
          const style = colorStyle(item);
          const selected = color === item;
          const myColor = myPrediction?.color === item;
          return (
            <button
              key={item}
              type="button"
              disabled={!open || Boolean(myPrediction)}
              onClick={() => setColor(item)}
              className={clsx(
                "color-glow group relative grid h-24 place-items-center rounded-2xl border transition-all sm:h-32",
                `color-${item}`,
                selected
                  ? "border-white/40 bg-white/[0.10] scale-[1.02]"
                  : "border-white/[0.08] bg-white/[0.035] hover:bg-white/[0.07]",
                myColor && "ring-2 ring-white/40",
                !open && "opacity-60",
              )}
            >
              <span className="absolute right-2 top-2 rounded-md bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-white/60">
                {multipliers[item]}×
              </span>
              {selected && (
                <span className="absolute inset-0 animate-pulse-ring rounded-2xl border border-white/30" />
              )}
              <span className="text-center">
                <span
                  className="mx-auto block h-9 w-9 rounded-full ring-4 ring-white/10 transition group-hover:scale-110 sm:h-11 sm:w-11"
                  style={{ background: style.hex }}
                />
                <span className={clsx("mt-2.5 block text-xs font-bold capitalize sm:text-sm", selected ? "text-white" : style.text)}>
                  {item}
                </span>
              </span>
              {myColor && <span className="absolute bottom-1.5 text-[9px] font-bold uppercase text-white/70">Your pick</span>}
              <span className="sr-only">Choose {item}</span>
            </button>
          );
        })}
      </div>

      {myPrediction ? (
        <div className="relative mt-5 rounded-xl border border-brand-cyan/25 bg-brand-cyan/[0.07] p-4 text-center text-sm">
          <LockKeyhole size={16} className="mx-auto mb-1.5 text-brand-cyan" />
          <span className="text-white/75">
            Prediction locked: <b className="capitalize text-white">{myPrediction.color}</b> · {formatCoins(myPrediction.amount)} coins
          </span>
          <p className="mt-1 text-xs text-white/35">
            Potential win {formatCoins(myPrediction.potentialWin)} coins. One prediction per round.
          </p>
        </div>
      ) : (
        <div className="relative mt-6">
          <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
            <label className="label mb-0" htmlFor="bet-amount">Bet amount (coins)</label>
            <span className="shrink-0 text-[11px] text-white/35">Balance: <b className="font-mono text-white/60">{formatCoins(coins)}</b></span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-ghost h-11 w-11 px-0 text-lg" onClick={() => setAmount((a) => Math.max(minBet, a - 10))}>−</button>
            <div className="relative min-w-0 flex-1">
              <Coins size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-gold" />
              <input
                id="bet-amount"
                type="number"
                min={minBet}
                max={maxBet}
                value={amount}
                onChange={(event) => setAmount(Number(event.target.value))}
                className="input py-2.5 pl-10 font-mono font-bold"
              />
            </div>
            <button type="button" className="btn-ghost h-11 w-11 px-0 text-lg" onClick={() => setAmount((a) => Math.min(maxBet, a + 10))}>+</button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {[minBet, 100, 500, maxBet].filter((v, i, arr) => arr.indexOf(v) === i).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setAmount(Math.min(maxBet, value))}
                className={clsx(
                  "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition",
                  amount === value ? "border-brand-violet/50 bg-brand-violet/15 text-brand-violet" : "border-white/[0.07] bg-white/[0.03] text-white/40 hover:text-white",
                )}
              >
                {formatCoins(value)}
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.06] bg-ink-950/50 px-4 py-3">
            <span className="flex items-center gap-1.5 text-xs text-white/45"><TrendingUp size={14} className="text-brand-green" /> Potential win</span>
            <span className="font-mono text-lg font-bold text-brand-green">
              {color ? formatCoins(potentialWin) : "—"}
              <span className="ml-2 text-[11px] font-normal text-white/30">{color ? `${multipliers[color]}×` : ""}</span>
            </span>
          </div>

          <button type="button" onClick={submit} disabled={disabled} className="btn-primary mt-4 w-full py-3.5 text-base">
            {pending ? <><Loader2 size={17} className="animate-spin" /> Placing…</> : !open ? <><Zap size={17} /> Waiting for next round</> : myPrediction ? "Already predicted" : !color ? "Select a colour" : `Predict ${color}`}
          </button>

          {message && (
            <p className={clsx("mt-3 flex items-center justify-center gap-1.5 text-center text-xs", message.ok ? "text-brand-green" : "text-brand-red")}>
              <Info size={13} /> {message.text}
            </p>
          )}
          {amount > coins && open && (
            <p className="mt-2 text-center text-xs text-brand-red">Insufficient coins — claim your daily bonus or wait for a win.</p>
          )}
        </div>
      )}
    </div>
  );
}
