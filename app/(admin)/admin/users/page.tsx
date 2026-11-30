import Link from "next/link";
import { Search, Users } from "lucide-react";
import { listUsers } from "@/lib/services/admin-service";
import { getSettings } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ToggleUserButton, AdjustCoinsForm } from "@/components/UserActions";
import { AdminCreateUserModal, RoleSelect } from "@/components/AdminUserModals";
import { Card, SectionHeader, EmptyState, formatCoins, formatDate } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "User management" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [params, admin, settings] = await Promise.all([
    searchParams,
    requireAdmin(),
    getSettings(),
  ]);
  const query = params.q ?? "";
  const users = await listUsers(query);
  // Show every account, including admins, so roles can be managed here.
  const players = users;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">User management</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Users & roles</h1>
        <p className="mt-1 text-sm text-white/40">{players.length} accounts found</p>
        <div className="mt-3">
          <AdminCreateUserModal welcomeBonus={settings.welcomeBonus} />
        </div>
      </header>

      <Card>
        <SectionHeader title="Search players" subtitle="Filter by name, email or phone" />
        <form action="/admin/users" method="get" className="flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input name="q" defaultValue={query} className="input pl-10" placeholder="Search users…" />
          </div>
          <button type="submit" className="btn-primary">Search</button>
          {query && <Link href="/admin/users" className="btn-ghost">Clear</Link>}
        </form>
      </Card>

      <Card className="p-0">
        <div className="p-5 pb-0">
          <SectionHeader title="All accounts" subtitle="Manage roles, suspend users or adjust virtual coins" />
        </div>
        {players.length === 0 ? (
          <EmptyState title="No players found" hint="Try a different search term." />
        ) : (
          <div className="table-wrap rounded-none border-x-0 border-b-0">
            <table className="w-full">
              <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                <tr>
                  <th className="th">Player</th>
                  <th className="th">Coins</th>
                  <th className="th hidden sm:table-cell">Played</th>
                  <th className="th">Won</th>
                  <th className="th hidden sm:table-cell">Joined</th>
                  <th className="th">Role</th>
                  <th className="th">Status</th>
                  <th className="th">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {players.map((user) => (
                  <tr key={user._id} className="tr-hover">
                    <td className="td">
                      <span className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-violet/40 to-brand-red/30 text-xs font-bold text-white">{user.avatar}</span>
                        <span>
                          <span className="block font-semibold text-white">{user.name}</span>
                          <span className="block text-[11px] text-white/35">{user.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className="td font-mono font-bold text-brand-gold">{formatCoins(user.coins)}</td>
                    <td className="td hidden font-mono sm:table-cell">{user.wins + user.losses}</td>
                    <td className="td font-mono text-brand-green">{formatCoins(user.totalWon)}</td>
                    <td className="td hidden text-white/40 sm:table-cell">{formatDate(user.createdAt, false)}</td>
                    <td className="td">
                      <RoleSelect
                        userId={user._id}
                        email={user.email}
                        role={user.role}
                        currentAdminId={admin._id}
                      />
                    </td>
                    <td className="td">
                      <span className={`chip border ${user.isActive ? "border-brand-green/30 bg-brand-green/10 text-brand-green" : "border-brand-red/30 bg-brand-red/10 text-brand-red"}`}>
                        {user.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="td">
                      <div className="flex items-center gap-1.5">
                        <AdjustCoinsForm userId={user._id} email={user.email} />
                        <ToggleUserButton userId={user._id} isActive={user.isActive} />
                      </div>
                    </td>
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
