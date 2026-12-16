import { BuildLogEditor } from "@/components/client/build-log-editor";
export default async function BuildEntryPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <BuildLogEditor id={id} />; }
