import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminLogin } from "@/components/admin/admin-login";
import { Sigil } from "@/components/magic/sigil";
import { Reveal } from "@/components/magic/reveal";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  if (await getAdminSession()) redirect("/admin/dashboard");

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-6 py-16">
      <Sigil className="absolute left-1/2 top-1/2 h-[min(120vw,46rem)] w-[min(120vw,46rem)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-30" />
      <Reveal className="relative w-full max-w-sm">
        <div className="arcane-card static p-8">
          <p className="eyebrow justify-center">Private</p>
          <h1 className="mt-2 text-center text-4xl font-semibold text-gilded">The Observatory</h1>
          <p className="mt-2 mb-8 text-center text-sm text-muted">Sign in to manage sessions, clients and services.</p>
          <AdminLogin />
        </div>
      </Reveal>
    </div>
  );
}
