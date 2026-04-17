import { notFound } from "next/navigation";
import { StudioFeaturePage } from "@/components/studio-feature-page";
import { featureMap, type WorkflowKind } from "@/lib/workflows";

export default async function FeaturePage({
  params
}: {
  params: Promise<{ feature: string }>;
}) {
  const { feature } = await params;
  const workflowId = feature as WorkflowKind;

  if (!featureMap[workflowId]) {
    notFound();
  }

  return <StudioFeaturePage workflowId={workflowId} />;
}
