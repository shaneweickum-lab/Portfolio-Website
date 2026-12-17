import type { Metadata } from "next";
import { AbyssGame } from "@/components/abyss/abyss-game";

export const metadata: Metadata = {
  title: { absolute: "Into the Abyss · The Proving Ground" },
  description: "Preview: build, program and dive an underwater robot with real buoyancy, drag and pressure.",
};

export default function AbyssPage() {
  return <AbyssGame />;
}
