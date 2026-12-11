import type { Metadata } from "next";
import { AppointmentDetail } from "@/components/admin/appointment-detail";

export const metadata: Metadata = { title: "Appointment" };

export default async function AppointmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppointmentDetail id={id} />;
}
