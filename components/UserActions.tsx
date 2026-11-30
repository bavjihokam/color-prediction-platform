"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Ban, CheckCircle2, Coins, Loader2 } from "lucide-react";
import { adjustCoinsAction, toggleUserStatusAction } from "@/app/actions/admin";

export function ToggleUserButton({ userId, isActive }: { userId: string; isActive: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await toggleUserStatusAction(userId);
          router.refresh();
        })
      }
      title={isActive ? "Suspend user" : "Activate user"}
      className={clsx(
        "grid h-8 w-8 place-items-center rounded-lg border transition",
        isActive
          ? "border-brand-red/25 bg-brand-red/10 text-brand-red hover:bg-brand-red/20"
          : "border-brand-green/25 bg-brand-green/10 text-brand-green hover:bg-brand-green/20",
      )}
    >
      {pending ? <Loader2 size={14} className="animate-spin" /> : isActive ? <Ban size={14} /> : <CheckCircle2 size={14} />}
    </button>
  );
}

export function AdjustCoinsForm({ userId, email }: { userId: string; email: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("userId", userId);
    startTransition(async () => {
      const result = await adjustCoinsAction(formData);
      setMessage(result.message);
      if (result.ok) {
        router.refresh();
        form.reset();
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="grid h-8 w-8 place-items-center rounded-lg border border-brand-gold/25 bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/20"
        title="Adjust coins"
      >
        <Coins size={14} />
      </button>
      {open && (
        <form onSubmit={submit} className="absolute right-0 top-10 z-20 w-64 space-y-2 rounded-xl border border-white/10 bg-ink-850 p-3 shadow-panel">
          <p className="truncate text-[11px] text-white/40">{email}</p>
          <input name="amount" type="number" required placeholder="Amount (+ or -)" className="input py-2 text-xs" />
          <input name="description" placeholder="Reason (optional)" className="input py-2 text-xs" />
          <button type="submit" disabled={pending} className="btn-primary w-full py-2 text-xs">
            {pending ? <Loader2 size={13} className="animate-spin" /> : "Apply"}
          </button>
          {message && <p className="text-[10px] text-white/50">{message}</p>}
        </form>
      )}
    </div>
  );
}
