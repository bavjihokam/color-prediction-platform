"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import clsx from "clsx";
import { Check, Coins, Loader2, QrCode, ShieldAlert } from "lucide-react";
import {
  confirmDemoOrderAction,
  createDemoOrderAction,
} from "@/app/actions/coins";
import { COIN_PACKS, type CoinPackId } from "@/lib/constants";
import { formatCoins } from "@/components/ui";

export function CoinStore({
  coins,
  hasPendingOrder,
}: {
  coins: number;
  hasPendingOrder: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [pack, setPack] = useState<CoinPackId>("popular");
  const [qr, setQr] = useState<{ url: string; orderId: string; coins: number } | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function generate() {
    setMessage(null);
    setQr(null);
    startTransition(async () => {
      const result = await createDemoOrderAction(pack);
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok && result.qrDataUrl && result.orderId) {
        setQr({ url: result.qrDataUrl, orderId: result.orderId, coins: result.coins ?? 0 });
        router.refresh();
      }
    });
  }

  function confirm() {
    if (!qr) return;
    setMessage(null);
    startTransition(async () => {
      const result = await confirmDemoOrderAction(qr.orderId);
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok) {
        setQr(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-brand-gold/30 bg-brand-gold/10 p-4">
        <p className="flex items-center gap-2 text-sm font-bold text-brand-gold">
          <ShieldAlert size={16} /> Demo mode — no real money
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-white/50">
          Ye QR code ek demo reference hai. Isme koi UPI ID, bank account ya payment gateway nahi hai.
          "Confirm" dabate hi aapko free virtual coins mil jayenge.
        </p>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/40">Choose a demo pack</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {COIN_PACKS.map((item) => {
            const active = pack === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setPack(item.id); setQr(null); setMessage(null); }}
                className={clsx(
                  "rounded-xl border p-3 text-left transition",
                  active
                    ? "border-brand-violet/50 bg-brand-violet/10"
                    : "border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.05]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{item.label}</span>
                  {active && <Check size={14} className="text-brand-violet" />}
                </div>
                <p className="mt-2 font-mono text-xl font-black text-white">
                  {formatCoins(item.coins)} <span className="text-[10px] font-medium text-white/35">coins</span>
                </p>
                <p className="mt-1 text-[10px] text-white/40">
                  Demo price: ₹{item.demoPrice}
                  {item.bonus > 0 && <span className="ml-1 text-brand-green">+{item.bonus} bonus</span>}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {!qr ? (
        <button type="button" onClick={generate} disabled={pending} className="btn-primary w-full py-3">
          {pending ? <Loader2 size={16} className="animate-spin" /> : <QrCode size={16} />}
          Generate demo QR
        </button>
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-ink-950/50 p-5 text-center">
          <div className="mx-auto w-fit rounded-xl bg-white p-3">
            <Image src={qr.url} alt="Demo payment QR" width={220} height={220} unoptimized />
          </div>
          <p className="mt-3 text-xs text-white/45">Order ID</p>
          <p className="break-all font-mono text-[11px] text-white/70">{qr.orderId}</p>
          <p className="mt-2 text-sm font-bold text-brand-green">+{formatCoins(qr.coins)} virtual coins</p>
          <button type="button" onClick={confirm} disabled={pending} className="btn-primary mt-4 w-full py-3">
            {pending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            Confirm demo payment
          </button>
          <button type="button" onClick={() => { setQr(null); setMessage(null); }} className="mt-2 text-[11px] text-white/35 hover:text-white">
            Cancel
          </button>
        </div>
      )}

      {message && (
        <p className={clsx("text-center text-xs", message.ok ? "text-brand-green" : "text-brand-red")}>
          {message.text}
        </p>
      )}

      <p className="flex items-center justify-center gap-1.5 text-[11px] text-white/30">
        <Coins size={13} className="text-brand-gold" /> Current balance: {formatCoins(coins)} virtual coins
      </p>
      {hasPendingOrder && (
        <p className="text-center text-[11px] text-brand-gold/70">
          You have a pending demo order — confirm it above or generate a new one.
        </p>
      )}
    </div>
  );
}
