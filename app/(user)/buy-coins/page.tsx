import { formatCoins, formatDate } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listUserOrders } from "@/lib/services/coin-order-service";
import { CoinStore } from "@/components/CoinStore";
import { CoinRequestModal } from "@/components/CoinRequestModal";
import { Card, SectionHeader, EmptyState } from "@/components/ui";
import clsx from "clsx";

export const dynamic = "force-dynamic";
export const metadata = { title: "Demo coin top-up" };

export default async function BuyCoinsPage() {
  const sessionUser = await requireUser();
  const [user, orders] = await Promise.all([
    getDb().then((db) => db.collections.users.findOne({ _id: sessionUser._id })),
    listUserOrders(sessionUser._id),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Virtual wallet</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Buy coins (demo)</h1>
        <p className="mt-1 text-sm text-white/40">Top up virtual coins with a demo QR — no real money involved.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <SectionHeader title="Demo coin store" subtitle="Scan, confirm, play — entirely virtual" />
          <CoinStore
            coins={user?.coins ?? sessionUser.coins}
            hasPendingOrder={orders.some((order) => order.status === "pending")}
          />
        </Card>

        <div className="space-y-5">
          <Card>
            <SectionHeader title="Your demo orders" subtitle="QR top-up history" />
            {orders.length === 0 ? (
              <EmptyState title="No demo orders yet" hint="Generate a QR above to get free virtual coins." />
            ) : (
              <div className="table-wrap">
                <table className="w-full">
                  <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                    <tr>
                      <th className="th">Pack</th>
                      <th className="th">Coins</th>
                      <th className="th">Status</th>
                      <th className="th hidden sm:table-cell">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {orders.slice(0, 20).map((order) => (
                      <tr key={order._id} className="tr-hover">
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
            )}
          </Card>

          <CoinRequestModal />
        </div>
      </div>

      <p className="text-center text-[11px] leading-relaxed text-white/25">
        This is a demonstration feature. No payment is processed, no money is collected and the coins
        have no cash value.
      </p>
    </div>
  );
}
