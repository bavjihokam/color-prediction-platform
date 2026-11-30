"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Loader2, UserPlus, X } from "lucide-react";
import {
  adminChangeRoleAction,
  adminCreateUserAction,
} from "@/app/actions/admin";
import type { UserRole } from "@/lib/db/types";

export function AdminCreateUserModal({ welcomeBonus }: { welcomeBonus: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [open, setOpen] = useState(false);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      const result = await adminCreateUserAction(formData);
      setOk(result.ok);
      setMessage(result.message);
      if (result.ok) {
        form.reset();
        router.refresh();
      }
    });
  }

  return (
    <>
      <button type="button" onClick={() => { setMessage(null); setOpen(true); }} className="btn-primary text-xs">
        <UserPlus size={14} /> Add new user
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
              className="panel max-h-[90vh] w-full max-w-sm space-y-4 overflow-y-auto p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">Add new user</h3>
                  <p className="mt-0.5 text-[11px] text-white/40">Create a player or admin account.</p>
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
                <label className="label" htmlFor="new-name">Full name</label>
                <input id="new-name" name="name" className="input" placeholder="Alex Morgan" required minLength={2} autoFocus />
              </div>
              <div>
                <label className="label" htmlFor="new-email">Email address</label>
                <input id="new-email" name="email" type="email" className="input" placeholder="player@example.com" required />
              </div>
              <div>
                <label className="label" htmlFor="new-phone">Phone (optional)</label>
                <input id="new-phone" name="phone" className="input" placeholder="+91 98765 43210" />
              </div>
              <div>
                <label className="label" htmlFor="new-password">Temporary password</label>
                <input id="new-password" name="password" type="password" className="input" placeholder="Min. 8 characters" required minLength={8} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="new-role">Role</label>
                  <select id="new-role" name="role" className="input" defaultValue="user">
                    <option value="user">Player</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="new-coins">Initial coins</label>
                  <input id="new-coins" name="coins" type="number" min="0" step="1" className="input" defaultValue={0} />
                </div>
              </div>
              <p className="text-[10px] text-white/30">Players normally receive {welcomeBonus} welcome coins on self-registration.</p>

              {message && (
                <p className={clsx("text-xs", ok ? "text-brand-green" : "text-brand-red")}>{message}</p>
              )}

              <div className="flex gap-2">
                <button type="button" onClick={() => setOpen(false)} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" disabled={pending} className="btn-primary flex-1">
                  {pending ? <Loader2 size={14} className="animate-spin" /> : "Create user"}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}
    </>
  );
}

export function RoleSelect({
  userId,
  email,
  role,
  currentAdminId,
}: {
  userId: string;
  email: string;
  role: UserRole;
  currentAdminId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const isSelf = userId === currentAdminId;

  function change(next: UserRole) {
    setError(null);
    startTransition(async () => {
      const result = await adminChangeRoleAction(userId, next);
      if (!result.ok) setError(result.message);
      router.refresh();
    });
  }

  return (
    <div>
      <select
        value={role}
        disabled={pending || isSelf}
        onChange={(event) => change(event.target.value as UserRole)}
        title={isSelf ? "You cannot change your own role" : `Change role for ${email}`}
        className={clsx(
          "rounded-lg border px-2 py-1.5 text-xs font-semibold outline-none transition disabled:opacity-50",
          role === "admin"
            ? "border-brand-violet/40 bg-brand-violet/10 text-brand-violet"
            : "border-white/10 bg-white/[0.04] text-white/60",
        )}
      >
        <option value="user">Player</option>
        <option value="admin">Admin</option>
      </select>
      {pending && <Loader2 size={11} className="mt-1 inline animate-spin text-brand-violet" />}
      {error && <span className="mt-0.5 block text-[10px] text-brand-red">{error}</span>}
    </div>
  );
}
