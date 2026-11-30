import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { adminLoginAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin sign in" };

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/dashboard");
  return (
    <AuthShell title="Administrator access" subtitle="Secure sign-in for platform operators." badge="Admin portal">
      <AuthForm mode="admin" action={adminLoginAction} />
    </AuthShell>
  );
}
