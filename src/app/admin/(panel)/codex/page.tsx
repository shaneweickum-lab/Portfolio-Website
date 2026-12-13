import type { Metadata } from "next";
import { CodexNotesView } from "@/components/admin/codex-notes-view";

export const metadata: Metadata = { title: "Codex notes" };

export default function CodexAdminPage() {
  return <CodexNotesView />;
}
