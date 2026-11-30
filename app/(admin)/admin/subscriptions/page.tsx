import { ShieldAlert, RefreshCcw, Calendar, BadgeCheck } from "lucide-react";
import { listAllSubscriptions } from "@/lib/services/payment-service";
import { Card, EmptyState, SectionHeader, formatCoins, formatDate } from "@/components/ui";
import clsx from "clsx";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin | Subscriptions" };

export default async function AdminSubscriptionsPage() {
  const subs = await listAllSubscriptions();

  const active = subs.filter((s) => s.status === "active").length;
  const expired = subs.filter((s) => s.status === "expired").length;
  const cancelled = subs.filter((s) => s.status === "cancelled").length;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">
          Digital subscription management
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
          Subscriptions
        </h1>
        <p className="mt-1 text-sm text-white/40">
          Subscriptions created by successful sandbox UPI payments. They unlock digital features/badges and
          are strictly tied to Payment Wallet records — never connected to Game Wallet coins.
        </p>
      </header>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/40">Active subscriptions</span>
            <BadgeCheck size={17} className="text-brand-green" />
          </div>
          <p className="mt-2 text-3xl font-black text-white">{active}</p>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/40">Expired</span>
            <Calendar size={17} className="text-brand-gold" />
          </div>
          <p className="mt-2 text-3xl font-black text-white">{expired}</p>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/40">Cancelled</span>
            <BadgeCheck size={17} className="text-brand-red" />
          </div>
          <p className="mt-2 text-3xl font-black text-white">{cancelled}</p>
        </div>
      </div>

      <Card>
        <SectionHeader title="All subscriptions" subtitle="Created from captured sandbox payments" />
        {subs.length === 0 ? (
          <EmptyState title="No subscriptions yet" hint="Subscriptions will appear after users complete sandbox UPI payments." />
        ) : (
          <div className="table-wrap">
            <table className="w-full">
              <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                <tr>
                  <th className="th">Subscription</th>
                  <th className="th">User</th>
                  <th className="th hidden sm:table-cell">Product</th>
                  <th className="th hidden sm:table-cell">Status</th>
                  <th className="th hidden sm:table-cell">Started</th>
                  <th className="th hidden sm:table-cell">Expires</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {subs.map((s) => (
                  <tr key={s._id} className="tr-hover">
                    <td className="td font-mono text-[11px] text-white/40">{s._id.slice(-8)}</td>
                    <td className="td">
                      <span className="block text-white">{s.userId.slice(-8)}</span>
                    </td>
                    <td className="td hidden text-white/40 sm:table-cell">{s.product}</td>
                    <td className="td hidden sm:table-cell">
                      <span className={clsx("chip border capitalize", s.status === "active" ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : s.status === "expired" ? "border-brand-gold/30 bg-brand-gold/10 text-brand-gold" : "border-brand-red/30 bg-brand-red/10 text-brand-red")}>
                        {s.status}
                      </span>
                    </td>
                    <td className="td hidden text-white/40 sm:table-cell">{formatDate(s.startedAt)}</td>
                    <td className="td hidden text-white/40 sm:table-cell">{formatDate(s.expiresAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}