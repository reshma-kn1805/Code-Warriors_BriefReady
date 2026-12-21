import type { Metadata } from "next";
import { WorkspaceClient } from "@/components/WorkspaceClient";

export const metadata: Metadata = {
  title: "Workspace",
  description: "Paste a client request and generate a quote-verified brief with prioritized questions.",
};

export default async function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string }>;
}) {
  const params = await searchParams;
  return <WorkspaceClient initialSampleId={params.sample} />;
}
