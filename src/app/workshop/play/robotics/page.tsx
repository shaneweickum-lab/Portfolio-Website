import type { Metadata } from "next";
import Link from "next/link";
import { Bot, Maximize2 } from "lucide-react";
import { WorkshopHeader } from "@/components/workshop/articles/workshop-header";
import { ProvingGround } from "@/components/robotics/proving-ground";

export const metadata: Metadata = {
  title: "The Proving Ground",
  description: "Design and program a robot to cross a map you can't see in advance. Build it by hand or paste in a design from an AI.",
};

export default function RoboticsPage() {
  return (
    <div>
      <WorkshopHeader
        icon={<Bot size={44} />}
        eyebrow="DreamWell Technology · Play & Learn"
        title="The Proving Ground"
        blurb="Build a robot from parts and sensors, write its program, then send it into a map that is generated fresh every run. You only get the briefing: the kinds of hazards, moving terrain and moving objects, never where they are. Everything is copy and paste, so you can design by hand or with any AI chat."
      />
      <div className="mx-auto mb-6 flex max-w-6xl flex-wrap items-center gap-3 px-6">
        <Link href="/proving-ground" className="btn-gold btn-sm"><Maximize2 size={14} /> Open the full-screen game</Link>
        <span className="text-xs text-muted">The same robot and missions in a dedicated game view, with a workshop, laboratory, arena and debrief.</span>
      </div>
      <ProvingGround />
    </div>
  );
}
