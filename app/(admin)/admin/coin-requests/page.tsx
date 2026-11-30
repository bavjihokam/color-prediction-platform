import { Clock3, Coins, ShieldAlert, RefreshCcw } from "lucide-react";
import { resolveCoinRequestAction } from "@/app/actions/payment";
import { listAllCoinRequests } from "@/lib/services/payment-service";
import { Card, EmptyState, SectionHeader, formatCoins, formatDate } from "@/components/ui";
import { ResolveCoinRequestButton } from "@/components/ResolveCoinRequestButton";
import clsx from "clsx";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin | Coin Requests" };

export default async function AdminCoinRequestsPage() {
  const orders = await listAllCoinRequests();

  const pending = orders.filter((r) => r.status === "pending");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">
          Virtual coin management
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
          Coin Requests
        </h1>
        <p className="mt-1 text-sm text-white/40">
          Manage virtual demo coin requests from players. Approved requests grant coins to the Game Wallet ONLY.
        </p>
      </header>

      <div className="grid gap-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase text-white/60">
          <Clock3 size={14} className="text-brand-gold" /> Pending requests ({pending.length})
        </div>

        {pending.length === 0 ? (
          <EmptyState title="No pending coin requests" hint="Player requests will appear here for admin approval." />
        ) : (
          <Card>
            <div className="table-wrap">
              <table className="w-full">
                <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                  <tr>
                    <th className="th">Request</th>
                    <th className="th">User</th>
                    <th className="th">Coins</th>
                    <th className="th hidden sm:table-cell">Reason</th>
                    <th className="th hidden sm:table-cell">Status</th>
                    <th className="th hidden sm:table-cell">Date</th>
                    <th className="th">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {pending.map((r) => (
                    <tr key={r._id} className="tr-hover">
                      <td className="td font-mono text-[11px] text-white/40">{r._id.slice(-8)}</td>
                      <td className="td">
                        <span className="block text-white">{r.userName}</span>
                        <span className="block text-[11px] text-white/35">{r.userEmail}</span>
                      </td>
                      <td className="td font-mono text-brand-gold">+{formatCoins(r.amount)}</td>
                      <td className="td hidden text-[11px] text-white/40 sm:table-cell truncate max-w-[160px]">
                        {r.reason || "—"}
                      </td>
                      <td className="td hidden sm:table-cell">
                        <span className="chip border border-brand-gold/30 bg-brand-gold/10 text-brand-gold text-[10px]">
                          {r.status}
                        </span>
                      </td>
                      <td className="td hidden text-white/40 sm:table-cell">{formatDate(r.createdAt)}</td>
                      <td className="td">
                        <ResolveCoinRequestButton
                          requestId={r._id}
                          action={resolveCoinRequestAction}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        <div className="flex items-center gap-2 text-xs font-semibold uppercase text-white/60">
          <RefreshCcw size={14} className="text-brand-violet" /> Historical requests ({orders.length - pending.length})
        </div>

        {orders.length === pending.length ? (
          <EmptyState title="No historical requests" hint="Processed coin requests will show up here for auditing." />
        ) : (
          <Card>
            <SectionHeader title="Processed requests" subtitle="Completed admin decisions" />
            <div className="table-wrap">
              <table className="w-full">
                <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                  <tr>
                    <th className="th">Request</th>
                    <th className="th">User</th>
                    <th className="th">Coins</th>
                    <th className="th hidden sm:table-cell">Reason</th>
                    <th className="th hidden sm:table-cell">Status</th>
                    <th className="th hidden sm:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {orders.filter((r) => r.status !== "pending").map((r) => (
                    <tr key={r._id} className="tr-hover">
                      <td className="td font-mono text-[11px] text-white/40">{r._id.slice(-8)}</td>
                      <td className="td">
                        <span className="block text-white">{r.userName}</span>
                        <span className="block text-[11px] text-white/35">{r.userEmail}</span>
                      </td>
                      <td className="td font-mono text-brand-gold">+{formatCoins(r.amount)}</td>
                      <td className="td hidden text-[11px] text-white/40 sm:table-cell truncate max-w-[160px]">
                        {r.reason || "—"}
                      </td>
                      <td className="td hidden sm:table-cell">
                        <span className={clsx("chip border capitalize", r.status === "approved" ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : "border-brand-red/30 bg-brand-red/10 text-brand-red")}>
                          {r.status}
                        </span>
                      </td>
                      <td className="td hidden text-white/40 sm:table-cell">{formatDate(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}