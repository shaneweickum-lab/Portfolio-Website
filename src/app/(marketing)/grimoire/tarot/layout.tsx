import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tarot Library",
  description: "All 78 tarot cards, upright and reversed: the Major and Minor Arcana with keywords and meanings.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
