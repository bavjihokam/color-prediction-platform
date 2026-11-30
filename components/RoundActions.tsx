"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, StopCircle } from "lucide-react";
import { adminCreateRoundAction, adminForceSettleAction } from "@/app/actions/game";

export function CreateRoundButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className="btn-primary text-xs"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await adminCreateRoundAction();
            setMessage(result.message);
            if (result.ok) router.refresh();
          })
        }
      >
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} New round
      </button>
      {message && <p className="mt-1 text-[10px] text-white/45">{message}</p>}
    </div>
  );
}

export function ForceSettleButton({ roundId }: { roundId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      title="Settle this round now"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await adminForceSettleAction(roundId);
          if (result.ok) router.refresh();
        })
      }
      className="grid h-8 w-8 place-items-center rounded-lg border border-brand-violet/25 bg-brand-violet/10 text-brand-violet hover:bg-brand-violet/20"
    >
      {pending ? <Loader2 size={14} className="animate-spin" /> : <StopCircle size={14} />}
    </button>
  );
}
