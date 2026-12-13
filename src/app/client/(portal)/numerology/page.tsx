import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { NumerologyCalculator } from "@/components/numerology/calculator";
import { NumerologyTabs } from "@/components/client/numerology-tabs";
import { PageHeader } from "@/components/client/page-header";

export const metadata = { title: "Numerology" };
export const dynamic = "force-dynamic";

export default async function SanctuaryNumerology() {
  const session = await getSession();
  if (!session) redirect("/client/login");
  const { data } = await supabaseServer().from("codex_profiles")
    .select("id, label, birth_name, birth_date").eq("client_id", session.clientId).order("is_self", { ascending: false }).order("created_at");
  return (
    <div>
      <PageHeader eyebrow="Numerology" title="Your numbers" subtitle="The full calculator, with every step of the working shown. Save the people you return to and they will be here next time." />
      <NumerologyTabs />
      <Suspense fallback={<div className="arcane-card static h-64 animate-pulse" />}>
        <NumerologyCalculator sanctuary={{ profiles: data ?? [] }} />
      </Suspense>
    </div>
  );
}
