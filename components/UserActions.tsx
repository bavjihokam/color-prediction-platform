"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Ban, CheckCircle2, Coins, Loader2, X } from "lucide-react";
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

  function openModal() {
    setMessage(null);
    setOpen(true);
  }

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
    <>
      <button
        type="button"
        onClick={openModal}
        className="grid h-8 w-8 place-items-center rounded-lg border border-brand-gold/25 bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/20"
        title="Adjust coins"
      >
        <Coins size={14} />
      </button>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4"
            onClick={() => setOpen(false)}
          >
            <form
              onSubmit={submit}
              onClick={(event) => event.stopPropagation()}
              className="panel w-full max-w-sm space-y-4 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">Adjust coins</h3>
                  <p className="mt-0.5 truncate text-[11px] text-white/40">{email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-white/50 hover:text-white"
                  aria-label="Close"
                >
                  <X size={15} />
                </button>
              </div>

              <div>
                <label htmlFor={`amount-${userId}`} className="label">
                  Amount (+ credit / − debit)
                </label>
                <input
                  id={`amount-${userId}`}
                  name="amount"
                  type="number"
                  required
                  step="1"
                  placeholder="e.g. 500 or -200"
                  className="input"
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor={`reason-${userId}`} className="label">
                  Reason (optional)
                </label>
                <input
                  id={`reason-${userId}`}
                  name="description"
                  placeholder="e.g. Bonus credit"
                  className="input"
                />
              </div>

              {message && (
                <p className={message.startsWith("Balance") ? "text-xs text-brand-green" : "text-xs text-brand-red"}>
                  {message}
                </p>
              )}

              <div className="flex gap-2">
                <button type="button" onClick={() => setOpen(false)} className="btn-ghost flex-1">
                  Cancel
                </button>
                <button type="submit" disabled={pending} className="btn-primary flex-1">
                  {pending ? <Loader2 size={14} className="animate-spin" /> : "Apply"}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}
    </>
  );
}
