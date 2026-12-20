import { rankSummariesQueryOptions } from "@/client/features/rank-tracking/queries";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  WarningIcon,
  PlusIcon,
  MagnifyingGlassMinusIcon,
} from "@phosphor-icons/react";
import {
  fmtInt,
  PageFrame,
  PageHead,
  Panel,
  PanelHead,
  SectionMessage,
} from "@/client/components/optic";
import { useDebouncedDraft } from "@/client/hooks/useDebouncedDraft";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { updateRankTrackingConfig } from "@/serverFunctions/rank-tracking";
import { SUBSCRIBE_ROUTE } from "@/shared/billing";
import {
  isScheduledCheckQueued,
  isScheduledRankTrackingInterval,
} from "@/shared/rank-tracking";
import type { RankTrackingListSearch } from "@/types/schemas/rank-tracking-search";
import {
  applyDomainListFilters,
  countActiveDomainListFilters,
  type DomainListFilters,
} from "../RankTrackingFilters";
import { Notice } from "./cells";
import { ScheduledChecksNotice } from "./notices";
import { ArchiveDialog } from "./dialogs";
import { ListFilters, TrackerGrid, type ConfigSummary } from "./TrackerGrid";
import { CreditsSkipNotice, RetryButton, StartPanel } from "./ListStates";

// Below this many domains the list is short enough to scan by eye, so the
// filter controls are more chrome than help. Still shown if filters are active
// (e.g. archiving dropped the count) so they never get orphaned.
const FILTER_BAR_MIN_DOMAINS = 6;

export function TrackerListPage({
  projectId,
  search,
  onSearchChange,
  onAddDomain,
}: {
  projectId: string;
  search: RankTrackingListSearch;
  onSearchChange: (next: RankTrackingListSearch) => void;
  onAddDomain: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [archiveTarget, setArchiveTarget] = useState<ConfigSummary | null>(
    null,
  );
  const [query, setQuery] = useDebouncedDraft(search.q ?? "", (q) =>
    onSearchChange({ ...search, q: q || undefined }),
  );
  const filters: DomainListFilters = {
    query,
    device: search.device ?? "all",
    locationCode: search.loc ? String(search.loc) : "all",
  };
  const setFilters = (next: DomainListFilters) => {
    setQuery(next.query);
    if (
      next.device === filters.device &&
      next.locationCode === filters.locationCode
    ) {
      return;
    }
    // Carry the typed query too, so the navigation does not revert it.
    onSearchChange({
      q: next.query || undefined,
      device: next.device === "all" ? undefined : next.device,
      loc: next.locationCode === "all" ? undefined : Number(next.locationCode),
    });
  };
  const clearFilters = () => {
    setQuery("");
    onSearchChange({});
  };

  const summariesQuery = useQuery(rankSummariesQueryOptions(projectId));
  const summaries = summariesQuery.data;
  const all = useMemo(() => summaries ?? [], [summaries]);
  const shown = applyDomainListFilters(all, filters);
  const activeFilterCount = countActiveDomainListFilters(filters);

  const archiveMutation = useMutation({
    mutationFn: (configId: string) =>
      updateRankTrackingConfig({
        data: { projectId, configId, isActive: false },
      }),
    onSuccess: () => {
      setArchiveTarget(null);
      void queryClient.invalidateQueries({
        queryKey: ["rankTrackingConfigSummaries", projectId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["rankTrackingConfigs", projectId],
      });
      toast.success(t("ranks.details.domain_archived"));
    },
  });

  const open = (summary: ConfigSummary) =>
    void navigate({
      to: "/p/$projectId/rank-tracking/$configId",
      params: { projectId, configId: summary.id },
    });

  const isEmpty = summaries?.length === 0;
  const showFilters =
    all.length >= FILTER_BAR_MIN_DOMAINS || activeFilterCount > 0;
  const creditSkips = all.filter(
    (summary) => summary.lastSkipReason === "insufficient_credits",
  ).length;
  const planSkips = all.filter(
    (summary) => summary.lastSkipReason === "plan_required",
  ).length;
  const now = Date.now();
  const queued = all.filter((summary) =>
    isScheduledCheckQueued(summary, summary.checkRunning, now),
  ).length;

  return (
    <PageFrame
      head={
        <PageHead
          title={t("ranks.title")}
          description={t("ranks.details.list_description")}
          actions={
            isEmpty ? null : (
              <button
                type="button"
                className="o-btn o-btn-primary"
                onClick={onAddDomain}
              >
                <PlusIcon aria-hidden />
                {t("ranks.add_domain")}
              </button>
            )
          }
        />
      }
    >
      <ScheduledChecksNotice
        hasScheduledCheck={all.some((summary) =>
          isScheduledRankTrackingInterval(summary.scheduleInterval),
        )}
        queued={queued}
      />
      {creditSkips > 0 ? <CreditsSkipNotice count={creditSkips} /> : null}
      {planSkips > 0 ? (
        <Notice
          tone="warn"
          icon={WarningIcon}
          title={`${t(
            planSkips === 1
              ? "ranks.details.scheduled_checks_skipped_one"
              : "ranks.details.scheduled_checks_skipped_many",
            { count: planSkips },
          )}.`}
          action={
            <Link
              className="o-btn o-btn-secondary o-sm"
              to={SUBSCRIBE_ROUTE}
              search={{ upgrade: true }}
            >
              {t("ranks.details.upgrade_plan")}
            </Link>
          }
        >
          {t("ranks.details.scheduled_checks_need_paid_plan")}
        </Notice>
      ) : null}

      {isEmpty ? (
        <StartPanel onAddDomain={onAddDomain} />
      ) : (
        <Panel className="rt-list" labelledBy="rt-list-title">
          <PanelHead
            id="rt-list-title"
            title={t("ranks.tracked_domains")}
            count={
              summaries
                ? activeFilterCount > 0
                  ? t("ranks.details.x_of_y", {
                      shown: fmtInt(shown.length),
                      total: fmtInt(all.length),
                    })
                  : fmtInt(all.length)
                : null
            }
          >
            {showFilters ? (
              <ListFilters
                all={all}
                search={search}
                filters={filters}
                activeFilterCount={activeFilterCount}
                onChange={setFilters}
                onClear={clearFilters}
              />
            ) : null}
          </PanelHead>
          {summariesQuery.isError && summaries ? (
            <div className="o-error-strip" role="alert">
              <WarningIcon aria-hidden />
              <span>
                {getStandardErrorMessage(
                  summariesQuery.error,
                  t("ranks.details.couldnt_refresh_domains"),
                )}
              </span>
              <RetryButton
                busy={summariesQuery.isFetching}
                onClick={() => void summariesQuery.refetch()}
              />
            </div>
          ) : null}
          {summariesQuery.isPending ? (
            <TrackerGrid
              loading
              projectId={projectId}
              rows={[]}
              all={[]}
              onOpen={open}
              onArchive={setArchiveTarget}
            />
          ) : !summaries ? (
            <SectionMessage
              icon={WarningIcon}
              tone="bad"
              divider
              title={t("ranks.details.failed_to_load_tracked_domains")}
              actions={
                <RetryButton
                  busy={summariesQuery.isFetching}
                  onClick={() => void summariesQuery.refetch()}
                />
              }
            >
              {getStandardErrorMessage(
                summariesQuery.error,
                t("ranks.details.something_wrong_retry"),
              )}
            </SectionMessage>
          ) : shown.length === 0 ? (
            <SectionMessage
              icon={MagnifyingGlassMinusIcon}
              divider
              title={t("ranks.details.no_domains_match")}
              actions={
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={clearFilters}
                >
                  {t("ranks.details.clear_filters")}
                </button>
              }
            >
              {t("ranks.details.try_another_filter")}
            </SectionMessage>
          ) : (
            <TrackerGrid
              projectId={projectId}
              rows={shown}
              all={all}
              onOpen={open}
              onArchive={setArchiveTarget}
            />
          )}
        </Panel>
      )}

      <ArchiveDialog
        target={archiveTarget}
        pending={archiveMutation.isPending}
        onConfirm={(id) => archiveMutation.mutate(id)}
        onClose={() => setArchiveTarget(null)}
      />
    </PageFrame>
  );
}
