import { localTrackersQueryOptions } from "./queries";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  WarningIcon,
  CaretRightIcon,
  MapPinIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import {
  ConfirmAction,
  PageFrame,
  PageHead,
  Panel,
  SectionMessage,
  Spinner,
  StartSteps,
} from "@/client/components/optic";
import {
  deleteLocalTracker,
  type listLocalTrackers,
} from "@/serverFunctions/local-seo";
import { formatNextCheck } from "@/client/features/rank-tracking/scheduleTime";
import { scheduleLabel } from "@/shared/rank-tracking";
import { formatLocalAreaLabel, LOCAL_AREAS, localAreaOf } from "./localAreas";
import {
  LocalListSkipNotices,
  ScheduledLocalChecksPausedNotice,
} from "./LocalNotices";
import { checkDay, GridGlyph } from "./LocalParts";
import { useDistanceUnit } from "./useDistanceUnit";

type Tracker = Awaited<ReturnType<typeof listLocalTrackers>>[number];

/** The tracked businesses, or how to start when there are none. */
export function LocalTrackerList({
  projectId,
  onAdd,
}: {
  projectId: string;
  onAdd: () => void;
}) {
  const { t } = useLocale();
  const query = useQuery(localTrackersQueryOptions(projectId));
  const [deleteTarget, setDeleteTarget] = useState<Tracker | null>(null);
  const firstVisit = query.isSuccess && query.data.length === 0;
  const trackers = query.data ?? [];
  const hasScheduledCheck = trackers.some(
    (tracker) => tracker.scheduleInterval !== "manual",
  );
  const creditSkips = trackers.filter(
    (tracker) => tracker.lastSkipReason === "insufficient_credits",
  ).length;
  const planSkips = trackers.filter(
    (tracker) => tracker.lastSkipReason === "plan_required",
  ).length;

  return (
    <PageFrame
      head={
        <PageHead
          title={t("local_seo.title")}
          description={t("local_seo.list_description")}
          actions={
            firstVisit ? null : (
              <button
                type="button"
                className="o-btn o-btn-primary"
                onClick={onAdd}
              >
                <PlusIcon aria-hidden />
                {t("local_seo.add_business")}
              </button>
            )
          }
        />
      }
    >
      <ScheduledLocalChecksPausedNotice hasScheduledCheck={hasScheduledCheck} />
      <LocalListSkipNotices creditSkips={creditSkips} planSkips={planSkips} />
      {firstVisit ? (
        <StartPanel onAdd={onAdd} />
      ) : (
        <section
          key={query.isPending ? "loading" : "loaded"}
          className="o-panel o-thick o-cast"
          aria-labelledby="ls-list-title"
        >
          <header className="o-res-head">
            <h2 className="o-panel-title" id="ls-list-title">
              {t("local_seo.tracked_businesses")}
              {query.data ? (
                <span className="o-count">{query.data.length}</span>
              ) : null}
            </h2>
          </header>
          {query.isPending ? (
            <ListGhost />
          ) : query.isError ? (
            <SectionMessage
              icon={WarningIcon}
              tone="bad"
              title={t("local_seo.couldnt_load_businesses")}
              divider
              actions={
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  disabled={query.isFetching}
                  onClick={() => void query.refetch()}
                >
                  {query.isFetching ? <Spinner size="xs" /> : null}
                  {t("ui.error_boundary.try_again")}
                </button>
              }
            >
              {getStandardErrorMessage(
                query.error,
                t("ui.error_boundary.title"),
              )}
            </SectionMessage>
          ) : (
            <ul className="o-ls-list">
              {query.data.map((tracker) => (
                <TrackerRow
                  key={tracker.id}
                  projectId={projectId}
                  tracker={tracker}
                  onDelete={() => setDeleteTarget(tracker)}
                />
              ))}
            </ul>
          )}
        </section>
      )}
      {deleteTarget ? (
        <DeleteDialog
          projectId={projectId}
          tracker={deleteTarget}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}
    </PageFrame>
  );
}

function TrackerRow({
  projectId,
  tracker,
  onDelete,
}: {
  projectId: string;
  tracker: Tracker;
  onDelete: () => void;
}) {
  const { t } = useLocale();
  const unit = useDistanceUnit();
  const area = localAreaOf(tracker);
  return (
    <li className="o-ls-biz">
      <Link
        to="/p/$projectId/local-seo/$trackerId"
        params={{ projectId, trackerId: tracker.id }}
        search={{}}
        className="o-ls-biz-link"
        aria-label={t("local_seo.open_business", { title: tracker.title })}
      >
        <span className="o-ls-biz-art">
          <GridGlyph size={tracker.gridSize} />
        </span>
        <span className="o-ls-biz-main">
          <b title={tracker.title}>{tracker.title}</b>
          <small>
            {tracker.address ??
              t("local_seo.listings_choices.no_public_address")}
          </small>
        </span>
        <span className="o-ls-biz-area">
          {area ? <b>{t(LOCAL_AREAS[area].nameKey)}</b> : null}
          <small>{formatLocalAreaLabel(tracker, unit, t)}</small>
        </span>
        <span className="o-ls-biz-sched">
          {tracker.lastSkipReason ? (
            <>
              <span
                className="o-ls-biz-skip"
                title={
                  tracker.lastSkipReason === "plan_required"
                    ? "The last scheduled check was skipped: scheduled checks need a paid plan"
                    : tracker.lastSkipReason === "no_keywords"
                      ? "The last scheduled check was skipped: no keywords tracked"
                      : "The last scheduled check was skipped: not enough credits"
                }
              >
                <WarningIcon aria-hidden />
                Skipped
              </span>
              <small>{scheduleLabel(tracker.scheduleInterval)}</small>
            </>
          ) : (
            <>
              <b>{scheduleLabel(tracker.scheduleInterval)}</b>
              {tracker.scheduleInterval !== "manual" && tracker.nextCheckAt ? (
                <small
                  title={`Next check ${formatNextCheck(tracker.nextCheckAt)}`}
                >
                  Next {checkDay(tracker.nextCheckAt)}
                </small>
              ) : null}
            </>
          )}
        </span>
        {/* Room for the delete button, which can't sit inside the link. */}
        <span aria-hidden />
        <CaretRightIcon className="o-ls-chev" aria-hidden />
      </Link>
      <button
        type="button"
        className="o-btn o-btn-quiet o-sm o-icon-btn o-ls-biz-del"
        aria-label={t("local_seo.delete_business_named", {
          title: tracker.title,
        })}
        title={t("local_seo.delete_business")}
        onClick={onDelete}
      >
        <TrashIcon aria-hidden />
      </button>
    </li>
  );
}

function ListGhost() {
  const { t } = useLocale();
  return (
    <ul
      className="o-ls-list"
      aria-busy
      aria-label={t("local_seo.loading_businesses")}
    >
      {[180, 240, 150].map((width) => (
        <li key={width} className="o-ls-biz o-ls-biz-ghost">
          <span className="o-ls-biz-link">
            <span className="o-ls-biz-art">
              <span className="o-ghost" style={{ width: 20, height: 20 }} />
            </span>
            <span className="o-ls-biz-main">
              <span className="o-ghost" style={{ width, height: 10 }} />
              <span
                className="o-ghost"
                style={{ width: width + 60, height: 8, marginTop: 8 }}
              />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** First visit: the action, then what local tracking does in three steps. */
function StartPanel({ onAdd }: { onAdd: () => void }) {
  const { t } = useLocale();
  return (
    <Panel labelledBy="ls-start-title">
      <SectionMessage
        size="page"
        icon={MapPinIcon}
        title={t("local_seo.start_title")}
        titleId="ls-start-title"
        actions={
          <button type="button" className="o-btn o-btn-primary" onClick={onAdd}>
            <PlusIcon aria-hidden />
            {t("local_seo.add_business")}
          </button>
        }
      />
      <StartSteps
        steps={[
          {
            title: t("local_seo.start_step_1_title"),
            body: t("local_seo.start_step_1_desc"),
          },
          {
            title: t("local_seo.start_step_2_title"),
            body: t("local_seo.start_step_2_desc"),
          },
          {
            title: t("local_seo.check_rankings"),
            body: t("local_seo.start_step_3_desc"),
          },
        ]}
      />
    </Panel>
  );
}

function DeleteDialog({
  projectId,
  tracker,
  onClose,
}: {
  projectId: string;
  tracker: Tracker;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () =>
      deleteLocalTracker({ data: { projectId, trackerId: tracker.id } }),
    onSuccess: async ({ deleted }) => {
      if (!deleted) {
        toast.error(t("local_seo.delete_wait_for_check"));
        return;
      }
      // Drop the detail entry too, or a later visit to that URL renders the
      // deleted business from cache before the refetch fails.
      queryClient.removeQueries({
        queryKey: ["localSeo", projectId, "tracker", tracker.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["localSeo", projectId, "trackers"],
      });
      onClose();
      toast.success(t("local_seo.business_deleted"));
    },
  });
  return (
    <ConfirmAction
      title={t("local_seo.delete_business_question", { title: tracker.title })}
      confirmLabel={t("local_seo.delete_business")}
      pending={remove.isPending}
      onClose={onClose}
      onConfirm={() => remove.mutate()}
    >
      {t("local_seo.delete_business_warning_short")}
    </ConfirmAction>
  );
}
