import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { CodexReport } from "@/components/numerology/codex-report";

export const metadata = { title: "Codex report", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ProfileReport({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const session = await getSession();
  if (!session) redirect("/client/login");
  const { data } = await supabaseServer().from("codex_profiles").select("label, birth_name, birth_date, hebrew_name").eq("id", id).eq("client_id", session.clientId).maybeSingle();
  if (!data) notFound();
  return (
    <div>
      <p className="num-no-print mb-6"><Link href="/client/codex" className="eyebrow transition-colors hover:text-bright"><ArrowLeft size={14} /> Your Codex</Link></p>
      <CodexReport locked initial={{ name: data.birth_name, dob: data.birth_date, hebrew: data.hebrew_name }} />
    </div>
  );
}
