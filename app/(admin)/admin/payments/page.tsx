import {
  Coins,
  LayoutList,
  XCircle,
  CheckCircle2,
  User,
  Clock3,
} from "lucide-react";
import { listAllOrders } from "@/lib/services/coin-order-service";
import { listAllCoinRequests, listAllPaymentOrders } from "@/lib/services/payment-service";
import { StatCard, SectionHeader, Card, formatCoins, formatDate } from "@/components/ui";
import clsx from "clsx";

/**
 * Admin Payment & Orders Overview.
 * Payment orders live ONLY under `paymentWallets`/`paymentOrders`/`paymentTransactions` —
 * these records CANNOT be conflated with Game Wallet (`users.coins`).
 */
export const dynamic = "force-dynamic";
export const metadata = { title: "Admin | Payments & Orders" };

export default async function AdminPaymentsPage() {
  const [paymentOrders, demoOrders, coinRequests] = await Promise.all([
    listAllPaymentOrders(),
    listAllOrders({ limit: 200 }),
    listAllCoinRequests(),
  ]);

  const paidPayments = paymentOrders.filter((o) => o.status === "paid").length;
  const pendingPayments = paymentOrders.filter((o) => o.status === "created").length;
  const failedPayments = paymentOrders.filter((o) => o.status === "failed").length;

  const pendingCoinRequests = coinRequests.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">
          Payment monitoring (Sandbox UPI)
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
          Payments & Demo Orders
        </h1>
        <p className="mt-1 text-sm text-white/40">
          Strict separation: Payment orders/subscriptions live under Payment Wallet records.
          They never add Game Wallet coins. Demo QR orders live under separate `coinOrders`.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-6">
        <StatCard label="Sandbox orders (total)" value={paymentOrders.length} icon={<LayoutList size={17} />} tone="violet" />
        <StatCard label="Captured" value={paidPayments} icon={<CheckCircle2 size={17} />} tone="green" />
        <StatCard label="Pending capture" value={pendingPayments} icon={<Clock3 size={17} />} tone="gold" />
        <StatCard label="Declined/failed" value={failedPayments} icon={<XCircle size={17} />} tone="red" />
        <StatCard label="Total ₹ collected" value={formatCoins(sumAmounts(paymentOrders.filter((o) => o.status === "paid")))} icon={<Coins size={17} />} tone="gold" />
        <StatCard label="Pending demo coin requests" value={pendingCoinRequests} icon={<User size={17} />} tone="cyan" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionHeader title="Sandbox Payment Orders" subtitle="₹ products / subscriptions only — never Game Wallet" />
          <div className="table-wrap">
            <table className="w-full">
              <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                <tr>
                  <th className="th">Order ID</th>
                  <th className="th">User</th>
                  <th className="th">Product</th>
                  <th className="th hidden sm:table-cell">₹ Amount</th>
                  <th className="th hidden sm:table-cell">Gateway Order</th>
                  <th className="th">Status</th>
                  <th className="th hidden sm:table-cell">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {paymentOrders.slice(0, 30).map((o) => (
                  <tr key={o._id} className="tr-hover">
                    <td className="td font-mono text-[11px] text-white/40">{o._id.slice(-8)}</td>
                    <td className="td">
                      <span className="block text-white">{o.userName}</span>
                      <span className="block text-[11px] text-white/35">{o.userEmail}</span>
                    </td>
                    <td className="td text-xs">{o.product}</td>
                    <td className="td hidden text-brand-gold sm:table-cell">₹{o.amount}</td>
                    <td className="td hidden text-[11px] text-white/40 sm:table-cell">{o.gatewayOrderId}</td>
                    <td className="td">
                      <span className={clsx("chip border capitalize", o.status === "paid" ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : o.status === "failed" ? "border-brand-red/30 bg-brand-red/10 text-brand-red" : "border-brand-gold/30 bg-brand-gold/10 text-brand-gold")}>
                        {o.status}
                      </span>
                    </td>
                    <td className="td hidden text-white/40 sm:table-cell">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <SectionHeader title="Demo Coin Orders (QR)" subtitle="Virtual packs — separate from payment orders" />
          <div className="table-wrap">
            <table className="w-full">
              <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                <tr>
                  <th className="th">Order</th>
                  <th className="th">User</th>
                  <th className="th hidden sm:table-cell">Pack</th>
                  <th className="th hidden sm:table-cell">Coins</th>
                  <th className="th">Status</th>
                  <th className="th hidden sm:table-cell">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {demoOrders.slice(0, 30).map((o) => (
                  <tr key={o._id} className="tr-hover">
                    <td className="td font-mono text-[11px] text-white/40">{o._id.slice(-8)}</td>
                    <td className="td text-xs text-white">{o.userName}</td>
                    <td className="td hidden capitalize sm:table-cell">{o.packId}</td>
                    <td className="td hidden font-mono text-brand-gold sm:table-cell">+{formatCoins(o.coins)}</td>
                    <td className="td">
                      <span className={clsx("chip border capitalize", o.status === "paid" ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : o.status === "pending" ? "border-brand-gold/30 bg-brand-gold/10 text-brand-gold" : "border-brand-red/30 bg-brand-red/10 text-brand-red")}>
                        {o.status}
                      </span>
                    </td>
                    <td className="td hidden text-white/40 sm:table-cell">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card>
        <SectionHeader title="Admin Approval — Virtual Coin Requests" subtitle={pendingCoinRequests ? `${pendingCoinRequests} pending request(s) awaiting your decision` : "No pending requests"} />
        <div className="table-wrap">
          <table className="w-full">
            <thead className="border-b border-white/[0.06] bg-white/[0.02]">
              <tr>
                <th className="th">Request</th>
                <th className="th">User</th>
                <th className="th">Coins</th>
                <th className="th hidden sm:table-cell">Reason</th>
                <th className="th">Status</th>
                <th className="th hidden sm:table-cell">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {coinRequests.length === 0 ? (
                <tr><td className="td text-center text-white/40 text-xs py-4">No coin requests yet</td></tr>
              ) : (
                coinRequests.map((r) => (
                  <tr key={r._id} className="tr-hover">
                    <td className="td font-mono text-[11px] text-white/40">{r._id.slice(-8)}</td>
                    <td className="td">
                      <span className="block text-white">{r.userName}</span>
                      <span className="block text-[11px] text-white/35">{r.userEmail}</span>
                    </td>
                    <td className="td font-mono text-brand-gold">+{formatCoins(r.amount)}</td>
                    <td className="td hidden text-[11px] text-white/40 sm:table-cell truncate max-w-[160px]">{r.reason}</td>
                    <td className="td">
                      <span className={clsx("chip border capitalize", r.status === "approved" ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : r.status === "rejected" ? "border-brand-red/30 bg-brand-red/10 text-brand-red" : "border-brand-gold/30 bg-brand-gold/10 text-brand-gold")}>
                        {r.status}
                      </span>
                    </td>
                    <td className="td hidden text-white/40 sm:table-cell">{formatDate(r.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function sumAmounts(orders: any[]) {
  return orders.reduce((s, o) => s + Number(o.amount || 0), 0);
}
