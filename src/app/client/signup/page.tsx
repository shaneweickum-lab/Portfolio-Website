import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/client";
import { SignupForm } from "@/components/client/signup-form";

export const metadata: Metadata = { title: "Create account", robots: "noindex, nofollow" };
export const dynamic = "force-dynamic";

export default async function SignupPage() {
  if (await getSession()) redirect("/client/dashboard");
  return <SignupForm />;
}
