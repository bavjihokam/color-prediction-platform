"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, XCircle, Loader2, Coins } from "lucide-react";
import clsx from "clsx";
import { resolveCoinRequestAction, type ServerActionResult } from "@/app/actions/payment";

interface Props {
  requestId: string;
  action: (requestId: string, action: "approved" | "rejected") => Promise<ServerActionResult>;
}

export function ResolveCoinRequestButton({ requestId, action }: Props) {
  const [pending, startTransition] = useTransition();
  const [selectedAction, setSelectedAction] = useState<"approved" | "rejected">("approved");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function handleClick() {
    setMessage(null);
    startTransition(async () => {
      const res = await action(requestId, selectedAction);
      setMessage({ ok: res.ok, text: res.message });
      if (res.ok) {
        setTimeout(() => setMessage(null), 2000);
      }
    });
  }

  return (
    <div className="flex items-center gap-1">
      <select
        value={selectedAction}
        onChange={(e) => setSelectedAction(e.target.value as "approved" | "rejected")}
        disabled={pending}
        className="px-2 py-1 rounded bg-white/[0.05] border border-white/[0.08] text-white/60 text-[10px] focus:outline-none focus:ring-1 focus:ring-brand-violet"
      >
        <option value="approved">✅ Approve</option>
        <option value="rejected">❌ Reject</option>
      </select>
      <button
        onClick={handleClick}
        disabled={pending}
        className={clsx(
          "px-2 py-1 rounded text-[10px] font-bold transition",
          selectedAction === "approved"
            ? "bg-brand-green/20 hover:bg-brand-green/30 text-brand-green border border-brand-green/30"
            : "bg-brand-red/20 hover:bg-brand-red/30 text-brand-red border border-brand-red/30",
        )}
      >
        {pending ? <Loader2 size={12} className="animate-spin" /> : selectedAction === "approved" ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
      </button>
      {message && (
        <span className={clsx("text-[10px]", message.ok ? "text-brand-green" : "text-brand-red")}>
          {message.text}
        </span>
      )}
    </div>
  );
}