"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import type { ActionState } from "@/app/actions/auth";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary mt-2 w-full py-3" disabled={pending}>
      {pending ? "Please wait…" : label}
      {!pending && <ArrowRight size={16} />}
    </button>
  );
}

export function AuthForm({
  mode,
  action,
}: {
  mode: "login" | "register" | "admin";
  action: Action;
}) {
  const [state, formAction] = useActionState(action, { ok: false, message: "" });
  const isRegister = mode === "register";
  const isAdmin = mode === "admin";

  return (
    <form action={formAction} className="space-y-4">
      {state.message && !state.ok && (
        <div className="rounded-xl border border-brand-red/30 bg-brand-red/10 px-4 py-3 text-sm text-brand-red">
          {state.message}
        </div>
      )}
      {isRegister && (
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <div className="relative">
            <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input id="name" name="name" className="input pl-10" placeholder="Alex Morgan" required autoComplete="name" />
          </div>
          {state.fieldErrors?.name && <p className="mt-1 text-xs text-brand-red">{state.fieldErrors.name[0]}</p>}
        </div>
      )}

      <div>
        <label className="label" htmlFor="email">Email address</label>
        <div className="relative">
          <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
          <input id="email" name="email" type="email" className="input pl-10" placeholder="you@example.com" required autoComplete="email" />
        </div>
        {state.fieldErrors?.email && <p className="mt-1 text-xs text-brand-red">{state.fieldErrors.email[0]}</p>}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="label mb-0" htmlFor="password">Password</label>
          {!isRegister && !isAdmin && (
            <span className="text-[11px] text-white/30">Min. 8 characters</span>
          )}
        </div>
        <div className="relative">
          <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
          <input id="password" name="password" type="password" className="input pl-10" placeholder="••••••••" required autoComplete={isRegister ? "new-password" : "current-password"} />
        </div>
        {state.fieldErrors?.password && <p className="mt-1 text-xs text-brand-red">{state.fieldErrors.password[0]}</p>}
      </div>

      {isRegister && (
        <div>
          <label className="label" htmlFor="phone">Phone (optional)</label>
          <input id="phone" name="phone" className="input" placeholder="+91 98765 43210" autoComplete="tel" />
        </div>
      )}

      <SubmitButton label={isRegister ? "Create account" : isAdmin ? "Enter admin panel" : "Sign in"} />

      {!isAdmin && (
        <p className="text-center text-xs text-white/40">
          {isRegister ? "Already have an account?" : "New to ColorPlay?"}{" "}
          <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-brand-violet hover:text-white">
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      )}
      {isAdmin && (
        <p className="text-center text-xs text-white/30">
          <Link href="/login" className="hover:text-white/60">← Back to player login</Link>
        </p>
      )}
    </form>
  );
}
