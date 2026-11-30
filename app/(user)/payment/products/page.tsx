import { ShieldAlert, CreditCard, Clock3, CheckCircle2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  listUserPaymentOrders,
  listUserSubscriptions,
} from "@/lib/services/payment-service";
import { PaymentProductsView } from "@/components/PaymentProductsView";
import { Card, SectionHeader, EmptyState, formatDate, formatCoins } from "@/components/ui";
import clsx from "clsx";

export const dynamic = "force-dynamic";
export const metadata = { title: "Digital Subscriptions & Products (UPI Sandbox)" };

export default async function PaymentProductsPage() {
  const user = await requireUser();
  const [dbUser, orders, subs] = await Promise.all([
    getDb().then((db) => db.collections.users.findOne({ _id: user._id })),
    listUserPaymentOrders(user._id),
    listUserSubscriptions(user._id),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">
          Payment Wallet (INR) — Strict Separation
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
          Digital Subscriptions & Products
        </h1>
        <p className="mt-1 text-sm text-white/40">
          Purchase legitimate digital subscriptions or products via Sandbox UPI gateway (₹10, ₹50, ₹100, ₹500).
          Transactions are verified on server and signature-checked.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Card>
          <SectionHeader title="UPI Sandbox Checkout" subtitle="Test mode — no real money" />
          <PaymentProductsView />
        </Card>

        <div className="space-y-5">
          <Card>
            <SectionHeader title="Payment Order History" subtitle="Captured & failed orders" />
            {orders.length === 0 ? (
              <EmptyState title="No payment orders yet" hint="Make a test payment above to see your orders here." />
            ) : (
              <div className="table-wrap">
                <table className="w-full">
                  <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                    <tr>
                      <th className="th">Order</th>
                      <th className="th">Product</th>
                      <th className="th hidden sm:table-cell">Amount</th>
                      <th className="th">Status</th>
                      <th className="th hidden sm:table-cell">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {orders.slice(0, 15).map((o) => (
                      <tr key={o._id} className="tr-hover">
                        <td className="td font-mono text-[11px] text-white/40">{o._id.slice(-8)}</td>
                        <td className="td text-xs text-white">{o.product}</td>
                        <td className="td hidden text-brand-gold sm:table-cell">₹{o.amount}</td>
                        <td className="td">
                          <span
                            className={clsx(
                              "chip border capitalize",
                              o.status === "paid"
                                ? "border-brand-green/30 bg-brand-green/10 text-brand-green"
                                : o.status === "failed"
                                  ? "border-brand-red/30 bg-brand-red/10 text-brand-red"
                                  : "border-brand-gold/30 bg-brand-gold/10 text-brand-gold",
                            )}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="td hidden text-white/40 sm:table-cell">{formatDate(o.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <SectionHeader title="Active Subscriptions" subtitle="Digital subscription entitlements" />
            {subs.length === 0 ? (
              <EmptyState title="No active subscriptions" hint="Buy a subscription product above to activate." />
            ) : (
              <div className="table-wrap">
                <table className="w-full">
                  <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                    <tr>
                      <th className="th">Product</th>
                      <th className="th">Status</th>
                      <th className="th hidden sm:table-cell">Expires</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {subs.map((s) => (
                      <tr key={s._id} className="tr-hover">
                        <td className="td text-xs text-white">{s.product}</td>
                        <td className="td">
                          <span className={clsx("chip border capitalize", s.status === "active" ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : "border-brand-red/30 bg-brand-red/10 text-brand-red")}>
                            {s.status}
                          </span>
                        </td>
                        <td className="td hidden text-white/40 sm:table-cell">{formatDate(s.expiresAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}