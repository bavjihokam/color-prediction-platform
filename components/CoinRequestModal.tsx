"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Send, Loader2, Coins, CheckCircle2 } from "lucide-react";
import { submitCoinRequestAction } from "@/app/actions/payment";

export function CoinRequestModal() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [amount, setAmount] = useState<number>(1000);
  const [reason, setReason] = useState<string>("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const res = await submitCoinRequestAction(amount, reason);
      setMessage({ ok: res.ok, text: res.message });
      if (res.ok) {
        setReason("");
        router.refresh();
      }
    });
  }

  return (
    <div className="rounded-xl border border-white/[0.08] bg-ink-950/60 p-5 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Coins size={16} className="text-brand-gold" /> Request Virtual Game Coins from Admin
        </h3>
        <p className="text-xs text-white/40 mt-1">
          Submit a custom request for virtual demo coins. Admin can review and approve/reject.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-[11px] font-semibold text-white/50 uppercase tracking-wider mb-1">
            Coin Amount
          </label>
          <input
            type="number"
            min={100}
            max={50000}
            step={100}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="input w-full font-mono text-brand-gold"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-white/50 uppercase tracking-wider mb-1">
            Reason / Note for Admin
          </label>
          <input
            type="text"
            placeholder="e.g. Testing high-tier predictions, demo gameplay reset..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="input w-full text-xs"
            maxLength={120}
          />
        </div>

        <button type="submit" disabled={pending} className="btn-primary w-full py-2.5 text-xs flex items-center justify-center gap-2">
          {pending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          Submit Virtual Coin Request
        </button>
      </form>

      {message && (
        <p className={clsx("text-center text-xs font-medium", message.ok ? "text-brand-green" : "text-brand-red")}>
          {message.text}
        </p>
      )}
    </div>
  );
}
