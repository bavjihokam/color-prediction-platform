"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { CheckCircle2, ShieldAlert, Sparkles, XCircle, ArrowRight, Lock } from "lucide-react";
import { createPaymentOrderAction, processPaymentAction } from "@/app/actions/payment";
import { UPI_PRODUCT_PACKS, type UpiProductId } from "@/lib/constants/upi-products";

export function PaymentProductsView() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedPack, setSelectedPack] = useState<UpiProductId>("sub_std");
  const [activeOrder, setActiveOrder] = useState<any>(null);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function handleCreateOrder() {
    setStatusMessage(null);
    startTransition(async () => {
      const res = await createPaymentOrderAction(selectedPack);
      if (res.ok && res.data) {
        setActiveOrder(res.data);
      } else {
        setStatusMessage({ ok: false, text: res.message });
      }
    });
  }

  function handleSimulatePayment(success: boolean) {
    if (!activeOrder) return;
    setStatusMessage(null);
    startTransition(async () => {
      const { order, payload } = activeOrder;
      const res = await processPaymentAction(order._id, payload.signature, payload.timestamp, success);
      setStatusMessage({ ok: res.ok, text: res.message });
      if (res.ok) {
        setActiveOrder(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Disclaimer banner */}
      <div className="rounded-xl border border-brand-violet/40 bg-brand-violet/10 p-4 text-xs leading-relaxed text-white/80">
        <p className="flex items-center gap-2 font-bold text-brand-violet uppercase tracking-wider">
          <ShieldAlert size={16} /> Strict Separation & UPI Gateway Sandbox
        </p>
        <p className="mt-1 text-white/60">
          Digital Subscriptions & Products rely strictly on <strong>Payment Wallet (₹)</strong>. 
          UPI payments <strong>NEVER add coins to the Game Wallet</strong>, and Game Winnings 
          can <strong>NEVER be converted to real money or cash withdrawals</strong>.
        </p>
      </div>

      {!activeOrder ? (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {UPI_PRODUCT_PACKS.map((pack) => {
              const selected = selectedPack === pack.id;
              return (
                <div
                  key={pack.id}
                  onClick={() => setSelectedPack(pack.id)}
                  className={clsx(
                    "cursor-pointer rounded-xl border p-4 transition flex flex-col justify-between",
                    selected
                      ? "border-brand-violet bg-brand-violet/10 ring-1 ring-brand-violet"
                      : "border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.05]",
                  )}
                >
                  <div>
                    <span className="chip border border-brand-gold/30 bg-brand-gold/10 text-brand-gold text-[10px] uppercase font-bold">
                      {pack.type === "subscription" ? "Subscription" : "Digital Pack"}
                    </span>
                    <h3 className="mt-2 text-sm font-bold text-white">{pack.name}</h3>
                  </div>
                  <div className="mt-4 flex items-baseline justify-between border-t border-white/[0.06] pt-3">
                    <span className="text-2xl font-black text-brand-green font-mono">₹{pack.amountInr}</span>
                    <span className="text-[11px] text-white/40">UPI Sandbox</span>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCreateOrder}
            disabled={pending}
            className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-sm"
          >
            <Sparkles size={16} /> Proceed to UPI Sandbox Checkout (₹{UPI_PRODUCT_PACKS.find((p) => p.id === selectedPack)?.amountInr})
          </button>
        </div>
      ) : (
        /* Sandbox Checkout Modal/Panel */
        <div className="rounded-xl border border-white/10 bg-ink-950 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-white/40 font-bold">UPI Gateway Sandbox</p>
              <h2 className="text-lg font-bold text-white">{activeOrder.order.product}</h2>
            </div>
            <span className="text-xl font-mono font-black text-brand-green">₹{activeOrder.order.amount}</span>
          </div>

          <div className="space-y-2 rounded-lg bg-black/40 p-3 text-xs font-mono text-white/60">
            <p><strong className="text-white">Gateway Order ID:</strong> {activeOrder.payload.gatewayOrderId}</p>
            <p className="break-all"><strong className="text-white">HMAC Signature:</strong> {activeOrder.payload.signature.slice(0, 32)}...</p>
            <p className="text-brand-gold text-[11px] mt-1">🔒 Server-side HMAC-SHA256 signature calculated. Strict Game Wallet isolation active.</p>
          </div>

          <p className="text-xs text-white/50 text-center">Simulate bank gateway webhook response:</p>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleSimulatePayment(true)}
              disabled={pending}
              className="btn-primary bg-brand-green/20 hover:bg-brand-green/30 border-brand-green/40 text-brand-green py-3 flex items-center justify-center gap-2"
            >
              <CheckCircle2 size={16} /> Simulate Success (Captured)
            </button>

            <button
              type="button"
              onClick={() => handleSimulatePayment(false)}
              disabled={pending}
              className="btn-ghost border-brand-red/40 bg-brand-red/10 text-brand-red hover:bg-brand-red/20 py-3 flex items-center justify-center gap-2"
            >
              <XCircle size={16} /> Simulate Failure (Declined)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveOrder(null)}
            className="w-full text-center text-xs text-white/40 hover:text-white"
          >
            Cancel simulation
          </button>
        </div>
      )}

      {statusMessage && (
        <p className={clsx("text-center text-xs font-medium p-3 rounded-lg border", statusMessage.ok ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : "border-brand-red/30 bg-brand-red/10 text-brand-red")}>
          {statusMessage.text}
        </p>
      )}
    </div>
  );
}
