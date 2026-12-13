import { CodexExplorer } from "@/components/numerology/codex-explorer";
import { NumerologyTabs } from "@/components/client/numerology-tabs";
import { PageHeader } from "@/components/client/page-header";

export const metadata = { title: "Numerology traditions" };

export default function SanctuaryCodex() {
  return (
    <div>
      <PageHeader eyebrow="Numerology" title="Traditions & figures" subtitle="One name read under Pythagorean, Chaldean, runic, Hebrew and Lo Shu methods, with figures and a relationship view. Each says what it rests on." />
      <NumerologyTabs />
      <CodexExplorer />
    </div>
  );
}
