import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { registerAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/dashboard");
  return (
    <AuthShell title="Create your account" subtitle="Get free virtual coins to start playing." badge="Start with free coins">
      <AuthForm mode="register" action={registerAction} />
    </AuthShell>
  );
}
