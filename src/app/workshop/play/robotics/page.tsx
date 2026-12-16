import type { Metadata } from "next";
import { Bot } from "lucide-react";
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
      <ProvingGround />
    </div>
  );
}
