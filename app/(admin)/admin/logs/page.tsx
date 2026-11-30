import { getAdminLogs } from "@/lib/services/admin-service";
import { Card, EmptyState, SectionHeader, formatDate } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Activity logs" };

const actionLabels: Record<string, string> = {
  update_settings: "Updated game configuration",
  adjust_coins: "Adjusted user coins",
  suspend_user: "Suspended a player",
  activate_user: "Activated a player",
  force_settle_round: "Force-settled a round",
  force_result: "Set winning colour before result",
  create_user: "Created a user account",
  change_user_role: "Changed a user role",
  create_round: "Created a round manually",
};

export default async function AdminLogsPage() {
  const logs = await getAdminLogs(200);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Audit trail</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Admin activity logs</h1>
        <p className="mt-1 text-sm text-white/40">Immutable record of administrative actions.</p>
      </header>

      <Card>
        <SectionHeader title="Activity" subtitle={`${logs.length} logged event(s)`} />
        {logs.length === 0 ? (
          <EmptyState title="No admin activity yet" hint="Actions such as coin adjustments and settings changes will appear here." />
        ) : (
          <div className="table-wrap">
            <table className="w-full">
              <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                <tr>
                  <th className="th">Action</th>
                  <th className="th">Details</th>
                  <th className="th">Administrator</th>
                  <th className="th">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {logs.map((log) => (
                  <tr key={log._id} className="tr-hover">
                    <td className="td">
                      <span className="chip border border-brand-violet/25 bg-brand-violet/10 text-brand-violet">
                        {actionLabels[log.action] ?? log.action}
                      </span>
                    </td>
                    <td className="td text-white/50">{log.details ?? "—"}</td>
                    <td className="td">{log.adminEmail}</td>
                    <td className="td text-white/40">{formatDate(log.createdAt)}</td>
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
