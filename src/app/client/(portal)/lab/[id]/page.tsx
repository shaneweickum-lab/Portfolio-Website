import { LabEditor } from "@/components/client/lab-editor";
export default async function PromptPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <LabEditor id={id} />; }
