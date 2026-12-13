import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CodexReport } from "@/components/numerology/codex-report";

export const metadata: Metadata = {
  title: "Numerology Codex Report",
  description: "A printable report of a name and birth date under several numerological traditions, with every step shown.",
  alternates: { canonical: "/grimoire/numerology/codex/report" },
  robots: { index: false },
};

export default function ReportPage() {
  return (
    <div className="px-6 pb-16 pt-14 md:pt-20">
      <div className="mx-auto max-w-4xl">
        <p className="num-no-print mb-8 text-center">
          <Link href="/grimoire/numerology/codex" className="eyebrow transition-colors hover:text-bright"><ArrowLeft size={14} /> The Codex</Link>
        </p>
        <CodexReport />
      </div>
    </div>
  );
}
