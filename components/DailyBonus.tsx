"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, Loader2 } from "lucide-react";
import { claimDailyBonusAction } from "@/app/actions/auth";
import { formatCoins } from "@/components/ui";

export function DailyBonus({ claimedToday, amount }: { claimedToday: boolean; amount: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function claim() {
    startTransition(async () => {
      const result = await claimDailyBonusAction();
      setMessage(result.message);
      if (result.ok) router.refresh();
    });
  }

  if (claimedToday) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-brand-green/20 bg-brand-green/[0.07] px-3 py-2 text-xs text-brand-green">
        <Check size={14} /> Daily bonus claimed
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" onClick={claim} disabled={pending} className="btn-ghost w-full border-brand-gold/25 bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/15">
        {pending ? <Loader2 size={15} className="animate-spin" /> : <CalendarDays size={15} />}
        Claim +{formatCoins(amount)} daily coins
      </button>
      {message && <p className="text-[11px] text-white/50">{message}</p>}
    </div>
  );
}
