import type { Metadata } from "next";
import { TestimonialsView } from "@/components/admin/testimonials-view";

export const metadata: Metadata = { title: "Testimonials" };

export default function TestimonialsPage() {
  return <TestimonialsView />;
}
