"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { updateSettingsAction } from "@/app/actions/admin";
import type { ActionState } from "@/app/actions/auth";
import type { Settings } from "@/lib/db/types";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary px-6 py-3" disabled={pending}>
      {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
      {pending ? "Saving…" : "Save configuration"}
    </button>
  );
}

function Field({
  label,
  name,
  defaultValue,
  hint,
  type = "number",
}: {
  label: string;
  name: string;
  defaultValue: string | number;
  hint?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={defaultValue} className="input" required />
      {hint && <p className="mt-1 text-[10px] text-white/30">{hint}</p>}
    </div>
  );
}

export function ConfigForm({ settings }: { settings: Settings }) {
  const [state, action] = useActionState<ActionState, FormData>(updateSettingsAction, {
    ok: false,
    message: "",
  });

  return (
    <form action={action} className="space-y-5">
      {state.message && (
        <p className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${state.ok ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : "border-brand-red/30 bg-brand-red/10 text-brand-red"}`}>
          {state.ok && <CheckCircle2 size={15} />} {state.message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Round duration (seconds)" name="roundDurationSec" defaultValue={settings.roundDurationSec} hint="Minimum 10 seconds" />
        <Field label="Minimum bet (coins)" name="minBet" defaultValue={settings.minBet} />
        <Field label="Maximum bet (coins)" name="maxBet" defaultValue={settings.maxBet} />
        <Field label="Welcome bonus (coins)" name="welcomeBonus" defaultValue={settings.welcomeBonus} />
        <Field label="Daily bonus (coins)" name="dailyBonus" defaultValue={settings.dailyBonus} />
      </div>

      <div className="rounded-xl border border-white/[0.07] bg-ink-950/40 p-4">
        <h3 className="text-sm font-bold text-white">Outcome probabilities</h3>
        <p className="mt-1 text-[11px] text-white/35">Relative weights used by the server-side random draw. They do not need to total 100.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Red weight" name="probRed" defaultValue={settings.probabilities.red} />
          <Field label="Green weight" name="probGreen" defaultValue={settings.probabilities.green} />
          <Field label="Violet weight" name="probViolet" defaultValue={settings.probabilities.violet} />
        </div>
      </div>

      <div className="rounded-xl border border-white/[0.07] bg-ink-950/40 p-4">
        <h3 className="text-sm font-bold text-white">Win multipliers</h3>
        <p className="mt-1 text-[11px] text-white/35">Payout multiplier for a correct colour prediction.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Red multiplier" name="multRed" defaultValue={settings.multipliers.red} />
          <Field label="Green multiplier" name="multGreen" defaultValue={settings.multipliers.green} />
          <Field label="Violet multiplier" name="multViolet" defaultValue={settings.multipliers.violet} />
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/[0.07] bg-ink-950/40 p-4">
        <span>
          <span className="block text-sm font-semibold text-white">Maintenance mode</span>
          <span className="mt-0.5 block text-[11px] text-white/35">Disables new predictions and registrations.</span>
        </span>
        <input name="maintenanceMode" type="checkbox" defaultChecked={settings.maintenanceMode} className="h-5 w-5 accent-[#9b5cff]" />
      </label>

      <Submit />
    </form>
  );
}
