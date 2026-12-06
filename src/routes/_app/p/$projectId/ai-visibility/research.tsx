import { createFileRoute } from "@tanstack/react-router";
import { LinkIcon, ListPlusIcon, ChatsIcon } from "@phosphor-icons/react";
import { z } from "zod";
import { PromptResearchPage } from "@/client/features/ai-visibility/PromptResearchPage";
import { PlanGate } from "@/client/features/billing/PlanGate";
import { useLocale } from "@/client/lib/i18n";
import { pageHead } from "@/client/lib/pageHead";

export const Route = createFileRoute(
  "/_app/p/$projectId/ai-visibility/research",
)({
  head: () => pageHead("Prompt Research"),
  validateSearch: z.object({ q: z.string().trim().max(100).optional() }),
  component: AiResearchRoute,
});

function AiResearchRoute() {
  const { t } = useLocale();
  const { projectId } = Route.useParams();
  const { q } = Route.useSearch();
  const features = [
    {
      icon: ChatsIcon,
      title: t("ai_visibility.research_feature_1_title"),
      body: t("ai_visibility.research_feature_1_body"),
    },
    {
      icon: LinkIcon,
      title: t("ai_visibility.research_feature_2_title"),
      body: t("ai_visibility.research_feature_2_body"),
    },
    {
      icon: ListPlusIcon,
      title: t("ai_visibility.research_feature_3_title"),
      body: t("ai_visibility.research_feature_3_body"),
    },
  ];
  return (
    <PlanGate
      projectId={projectId}
      feature={t("ai_visibility.research_features_title")}
      description={t("ai_visibility.details.research_gate_description")}
      features={features}
    >
      <PromptResearchPage key={projectId} projectId={projectId} keyword={q} />
    </PlanGate>
  );
}
