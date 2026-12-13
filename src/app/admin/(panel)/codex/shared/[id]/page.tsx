import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { CodexReport } from "@/components/numerology/codex-report";

export const metadata = { title: "Shared Codex profile" };
export const dynamic = "force-dynamic";

// The panel layout has already confirmed an admin session. Only a profile its owner is currently sharing can be opened.
export default async function SharedProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const { data } = await supabaseServer().from("codex_profiles")
    .select("label, birth_name, birth_date, hebrew_name, shared_at, client:clients(name, email)").eq("id", id).not("shared_at", "is", null).maybeSingle();
  if (!data) notFound();
  const c = Array.isArray(data.client) ? data.client[0] : data.client;
  return (
    <div>
      <p className="num-no-print mb-4"><Link href="/admin/codex" className="eyebrow transition-colors hover:text-bright"><ArrowLeft size={14} /> Codex</Link></p>
      <p className="num-no-print mb-8 text-sm text-muted">Shared by {c?.name ?? "a client"} ({c?.email}) as &ldquo;{data.label}&rdquo; on {new Date(data.shared_at).toLocaleDateString()}. They can stop sharing at any time.</p>
      <CodexReport locked initial={{ name: data.birth_name, dob: data.birth_date, hebrew: data.hebrew_name }} />
    </div>
  );
}
