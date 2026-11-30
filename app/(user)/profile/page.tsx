import { CalendarDays, Coins, Mail, ShieldCheck, Trophy, UserRound } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { toPublicUser } from "@/lib/db/types";
import { ProfileForm, PasswordForm } from "@/components/ProfileForms";
import { Card, SectionHeader, formatCoins, formatDate } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  const publicUser = toPublicUser(user);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Your account</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Profile & settings</h1>
      </header>

      <Card className="relative overflow-hidden border-brand-violet/20 bg-gradient-to-br from-brand-violet/[0.10] to-transparent">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-violet to-brand-red text-2xl font-black text-white shadow-glow">
            {user.avatar}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-white">{user.name}</h2>
            <p className="flex items-center gap-1.5 text-sm text-white/45"><Mail size={13} /> {user.email}</p>
          </div>
          <span className="chip border border-brand-green/30 bg-brand-green/10 text-brand-green">
            <ShieldCheck size={12} /> Active player
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-5 sm:grid-cols-4">
          {[
            { icon: Coins, label: "Coins", value: formatCoins(user.coins) },
            { icon: Trophy, label: "Wins", value: user.wins },
            { icon: UserRound, label: "Predictions", value: user.wins + user.losses },
            { icon: CalendarDays, label: "Joined", value: formatDate(user.createdAt, false) },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label}>
              <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-white/35"><Icon size={11} /> {label}</p>
              <p className="mt-1 font-mono text-sm font-bold text-white">{value}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionHeader title="Personal details" subtitle="Update your display information" />
          <ProfileForm name={publicUser.name} phone={publicUser.phone} />
        </Card>
        <Card>
          <SectionHeader title="Security" subtitle="Change your account password" />
          <PasswordForm />
          <p className="mt-5 text-[11px] text-white/30">Account ID: <span className="font-mono">{user._id}</span></p>
        </Card>
      </div>
    </div>
  );
}
