import type { Metadata } from "next";
import { Suspense } from "react";
import { AppointmentsView } from "@/components/admin/appointments-view";
import { LoadingState } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Appointments" };

export default function AppointmentsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AppointmentsView />
    </Suspense>
  );
}
