import { queryClient as appQueryClient } from "@/client/tanstack-db/queryClient";
import { rankConfigsQueryOptions } from "@/client/features/rank-tracking/queries";
import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  WarningIcon,
  ArrowClockwiseIcon,
  MagnifyingGlassMinusIcon,
} from "@phosphor-icons/react";
import {
  PageFrame,
  Panel,
  SectionMessage,
  Spinner,
} from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import {
  TrackerHeadShell,
  TrackerLoading,
} from "@/client/features/rank-tracking/optic/TrackerChrome";
import { TrackerPage } from "@/client/features/rank-tracking/optic/TrackerPage";
import { TrackerFormDialog } from "@/client/features/rank-tracking/optic/TrackerFormDialog";
import { rankTrackingDetailSearchSchema } from "@/types/schemas/rank-tracking-search";

export const Route = createFileRoute(
  "/_app/p/$projectId/rank-tracking/$configId",
)({
  validateSearch: rankTrackingDetailSearchSchema,
  loader: ({ params }) => {
    void appQueryClient.prefetchQuery(
      rankConfigsQueryOptions(params.projectId),
    );
  },
  component: RankTrackingConfigRoute,
});

function RankTrackingConfigRoute() {
  const { projectId, configId } = Route.useParams();
  const { t } = useLocale();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  const [settingsKeywords, setSettingsKeywords] = useState<number | null>(null);
  const [addLocationKeywords, setAddLocationKeywords] = useState<number | null>(
    null,
  );

  const configsQuery = useQuery(rankConfigsQueryOptions(projectId));
  const configs = configsQuery.data;
  const config = configs?.find((c) => c.id === configId) ?? null;

  const invalidateConfigs = () => {
    void queryClient.invalidateQueries({
      queryKey: ["rankTrackingConfigs", projectId],
    });
    void queryClient.invalidateQueries({
      queryKey: ["rankTrackingConfigSummaries", projectId],
    });
  };

  if (configsQuery.isPending) return <TrackerLoading projectId={projectId} />;

  if (!configs || !config) {
    return (
      <PageFrame head={<TrackerHeadShell projectId={projectId} />}>
        <Panel>
          {!configs ? (
            <SectionMessage
              icon={WarningIcon}
              tone="bad"
              title={t("ranks.details.couldnt_load_tracker")}
              actions={
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  disabled={configsQuery.isFetching}
                  onClick={() => void configsQuery.refetch()}
                >
                  {configsQuery.isFetching ? (
                    <Spinner size="xs" />
                  ) : (
                    <ArrowClockwiseIcon aria-hidden />
                  )}
                  {t("ui.error_boundary.try_again")}
                </button>
              }
            >
              {getStandardErrorMessage(
                configsQuery.error,
                t("ranks.details.something_wrong_retry"),
              )}
            </SectionMessage>
          ) : (
            <SectionMessage
              icon={MagnifyingGlassMinusIcon}
              title={t("ranks.details.tracker_not_here")}
              actions={
                <Link
                  className="o-btn o-btn-secondary o-sm"
                  to="/p/$projectId/rank-tracking"
                  params={{ projectId }}
                >
                  {t("ranks.details.back_to_tracked_domains")}
                </Link>
              }
            >
              {t("ranks.details.tracker_archived_or_other_project")}
            </SectionMessage>
          )}
        </Panel>
      </PageFrame>
    );
  }

  return (
    <>
      <TrackerPage
        key={config.id}
        config={config}
        configs={configs}
        projectId={projectId}
        search={search}
        onSearchChange={(update) => {
          void navigate({
            from: Route.fullPath,
            search: (prev) => ({ ...prev, ...update }),
            replace: true,
          });
        }}
        onEdit={(keywordCount) => setSettingsKeywords(keywordCount)}
        onAddLocation={(keywordCount) => setAddLocationKeywords(keywordCount)}
      />
      {settingsKeywords !== null ? (
        <TrackerFormDialog
          projectId={projectId}
          existingConfig={config}
          onClose={() => setSettingsKeywords(null)}
          onAddLocation={() => {
            const count = settingsKeywords;
            setSettingsKeywords(null);
            setAddLocationKeywords(count);
          }}
          onSaved={() => {
            setSettingsKeywords(null);
            invalidateConfigs();
          }}
        />
      ) : null}
      {addLocationKeywords !== null ? (
        <TrackerFormDialog
          projectId={projectId}
          addLocationFrom={{ config, keywordCount: addLocationKeywords }}
          onClose={() => setAddLocationKeywords(null)}
          onConfigCreated={invalidateConfigs}
          onSaved={(createdConfigId) => {
            setAddLocationKeywords(null);
            invalidateConfigs();
            if (createdConfigId) {
              for (const key of [
                "rankTrackingResults",
                "rankTrackingCostEstimate",
                "rankTrackingLatestRun",
              ]) {
                void queryClient.invalidateQueries({
                  queryKey: [key, projectId, createdConfigId],
                });
              }
              void navigate({
                to: "/p/$projectId/rank-tracking/$configId",
                params: { projectId, configId: createdConfigId },
              });
            }
          }}
        />
      ) : null}
    </>
  );
}
