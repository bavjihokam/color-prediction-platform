import { requireUser } from "@/lib/auth";
import { UserShell } from "@/components/UserShell";

export const dynamic = "force-dynamic";

export default async function PlayerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <UserShell name={user.name} coins={user.coins}>
      {children}
    </UserShell>
  );
}
