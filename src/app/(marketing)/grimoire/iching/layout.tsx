import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "I Ching",
  description: "The 64 hexagrams of the I Ching, with their judgements and images for contemplation.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
