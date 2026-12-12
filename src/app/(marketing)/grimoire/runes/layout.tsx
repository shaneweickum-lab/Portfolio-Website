import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Elder Futhark Runes",
  description: "The 24 runes of the Elder Futhark: their names, sounds, symbols and meanings for reflection.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
