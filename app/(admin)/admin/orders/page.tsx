import { Coins, ShoppingBag, Clock3, CheckCircle2 } from "lucide-react";
import { listAllOrders, getOrderStats } from "@/lib/services/coin-order-service";
import { StatCard, SectionHeader, Card, formatCoins, formatDate } from "@/components/ui";
import clsx from "clsx";

export const dynamic = "force-dynamic";
export const metadata = { title: "Demo coin orders" };

export default async function AdminOrdersPage() {
  const [orders, stats] = await Promise.all([listAllOrders({ limit: 150 }), getOrderStats()]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Demo top-ups</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Demo coin orders</h1>
        <p className="mt-1 text-sm text-white/40">
          QR top-ups are virtual — no real payments are collected or processed.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Total demo orders" value={stats.total} icon={<ShoppingBag size={17} />} tone="violet" />
        <StatCard label="Completed" value={stats.paid} icon={<CheckCircle2 size={17} />} tone="green" />
        <StatCard label="Pending" value={stats.pending} icon={<Clock3 size={17} />} tone="gold" />
        <StatCard label="Coins issued" value={formatCoins(stats.coinsIssued)} icon={<Coins size={17} />} tone="cyan" />
      </div>

      <Card>
        <SectionHeader title="All demo orders" subtitle="Newest first" />
        <div className="table-wrap">
          <table className="w-full">
            <thead className="border-b border-white/[0.06] bg-white/[0.02]">
              <tr>
                <th className="th">Order</th>
                <th className="th">User</th>
                <th className="th">Pack</th>
                <th className="th">Coins</th>
                <th className="th">Status</th>
                <th className="th hidden sm:table-cell">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {orders.map((order) => (
                <tr key={order._id} className="tr-hover">
                  <td className="td font-mono text-[11px] text-white/40">{order._id.slice(-8)}</td>
                  <td className="td">
                    <span className="block font-semibold text-white">{order.userName}</span>
                    <span className="block text-[11px] text-white/35">{order.userEmail}</span>
                  </td>
                  <td className="td capitalize">{order.packId}</td>
                  <td className="td font-mono text-brand-gold">+{formatCoins(order.coins)}</td>
                  <td className="td">
                    <span
                      className={clsx(
                        "chip border capitalize",
                        order.status === "paid"
                          ? "border-brand-green/30 bg-brand-green/10 text-brand-green"
                          : order.status === "pending"
                            ? "border-brand-gold/30 bg-brand-gold/10 text-brand-gold"
                            : "border-brand-red/30 bg-brand-red/10 text-brand-red",
                      )}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="td hidden text-white/40 sm:table-cell">{formatDate(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
