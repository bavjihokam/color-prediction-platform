"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Loader2, Save } from "lucide-react";
import {
  changePasswordAction,
  updateProfileAction,
  type ActionState,
} from "@/app/actions/auth";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary px-5 py-2.5" disabled={pending}>
      {pending ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
      {pending ? "Saving…" : label}
    </button>
  );
}

function Feedback({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p className={state.ok ? "text-xs text-brand-green" : "text-xs text-brand-red"}>
      {state.ok && <Check size={12} className="mr-1 inline" />}
      {state.message}
    </p>
  );
}

export function ProfileForm({ name, phone }: { name: string; phone: string }) {
  const [state, action] = useActionState(updateProfileAction, { ok: false, message: "" });
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="profile-name">Full name</label>
        <input id="profile-name" name="name" defaultValue={name} className="input" required minLength={2} />
      </div>
      <div>
        <label className="label" htmlFor="profile-phone">Phone</label>
        <input id="profile-phone" name="phone" defaultValue={phone} className="input" placeholder="Optional" />
      </div>
      <Feedback state={state} />
      <Submit label="Save changes" />
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, { ok: false, message: "" });
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="current-password">Current password</label>
        <input id="current-password" name="currentPassword" type="password" className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="new-password">New password</label>
        <input id="new-password" name="newPassword" type="password" className="input" required minLength={8} />
      </div>
      <Feedback state={state} />
      <Submit label="Update password" />
    </form>
  );
}
