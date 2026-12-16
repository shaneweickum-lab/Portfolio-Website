import { Classroom } from "@/components/client/classroom";

export default async function ClassroomPage({ params }: { params: Promise<{ school: string }> }) {
  const { school } = await params;
  return <Classroom school={school === "technology" ? "technology" : "magick"} />;
}
