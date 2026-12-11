import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { PageHead } from "@/client/components/optic";
import { GateHeadProvider } from "@/client/features/projects/GateFrame";
import { DESCRIPTION_KEY as TRACKING_DESCRIPTION_KEY } from "@/client/features/ai-visibility/TrackingParts";
import { AiResearchSetupGate } from "@/client/features/ai-visibility/AiResearchSetupGate";
import {
  aiResearchSetupQueryOptions,
  aiTrackerQueryOptions,
} from "@/client/features/ai-visibility/shared";
import { ProjectWebsiteGate } from "@/client/features/projects/ProjectWebsiteGate";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import { queryClient } from "@/client/tanstack-db/queryClient";
import { pageHead } from "@/client/lib/pageHead";

export const Route = createFileRoute("/_app/p/$projectId/ai-visibility")({
  head: () => pageHead(getTranslation("nav.prompt_tracking")),
  // The setup gate below mounts only after the website gate, and each page
  // here only after setup. Start setup and the tracker every page reads
  // together on link intent and on a full load, without holding up navigation.
  loader: ({ params }) => {
    void queryClient.prefetchQuery(
      aiResearchSetupQueryOptions(params.projectId),
    );
    void queryClient.prefetchQuery(aiTrackerQueryOptions(params.projectId));
  },
  component: AiVisibilityLayout,
});

function AiVisibilityLayout() {
  const { projectId } = Route.useParams();
  const { t } = useLocale();
  const research = useLocation({
    select: (location) => location.pathname.endsWith("/research"),
  });
  // The setup screens keep the title of the page they stand in for.
  const gateHead = research ? (
    <PageHead
      title={t("ai_visibility.research_title")}
      description={t("ai_visibility.research_description")}
    />
  ) : (
    <PageHead
      title={t("nav.prompt_tracking")}
      description={t(TRACKING_DESCRIPTION_KEY)}
    />
  );
  return (
    // Each page owns its scroll (Optic's PageFrame); the gates' own screens
    // get the page's gutter from the area stylesheet.
    <div className="o-area-ai-visibility" key={projectId}>
      <GateHeadProvider value={gateHead}>
        <ProjectWebsiteGate projectId={projectId}>
          <AiResearchSetupGate
            projectId={projectId}
            intro={
              research
                ? {
                    title: t("ai_visibility.details.research_setup_title"),
                    body: t("ai_visibility.details.research_setup_body"),
                  }
                : undefined
            }
          >
            <Outlet />
          </AiResearchSetupGate>
        </ProjectWebsiteGate>
      </GateHeadProvider>
    </div>
  );
}
