import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/client";
import { LoginForm } from "@/components/client/login-form";

export const metadata: Metadata = { title: "Log in", robots: "noindex, nofollow" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getSession()) redirect("/client/dashboard");
  return <LoginForm />;
}
