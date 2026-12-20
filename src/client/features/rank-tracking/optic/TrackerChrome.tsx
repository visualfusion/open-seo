import { shortDate } from "./positions";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  MonitorIcon,
  PlusIcon,
  ArrowClockwiseIcon,
  GearSixIcon,
  DeviceMobileIcon,
} from "@phosphor-icons/react";
import {
  PageFrame,
  PageHead,
  Seg,
  Spinner,
  cssVars,
} from "@/client/components/optic";
import { parseDbTimestamp } from "@/client/lib/db-timestamp";
import { useLocale } from "@/client/lib/i18n";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";
import type {
  ComparePeriod,
  RankTrackingDetailSearch,
} from "@/types/schemas/rank-tracking-search";
import { formatNextCheck } from "../scheduleTime";
import type { useRankRunPolling } from "../useRankRunPolling";
import { type Device } from "./positions";
import { LocationSwitcher } from "./LocationSwitcher";

const COMPARE_OPTION_KEYS: { value: ComparePeriod; labelKey: string }[] = [
  { value: "1d", labelKey: "ranks.details.days_1" },
  { value: "7d", labelKey: "ranks.details.days_7" },
  { value: "30d", labelKey: "ranks.details.days_30" },
  { value: "90d", labelKey: "ranks.details.days_90" },
];

export function TrackerHead({
  config,
  configs,
  projectId,
  search,
  onEdit,
  onAdd,
  onAddLocation,
}: {
  config: RankTrackingConfig;
  configs: RankTrackingConfig[];
  projectId: string;
  search: RankTrackingDetailSearch;
  onEdit: () => void;
  onAdd?: () => void;
  onAddLocation: () => void;
}) {
  const { t } = useLocale();
  const active = configs.filter((other) => other.isActive);

  return (
    <PageHead
      parent={<RankTrackingCrumb projectId={projectId} />}
      title={config.domain}
      meta={
        <LocationSwitcher
          config={config}
          activeConfigs={active}
          projectId={projectId}
          search={search}
          onAddLocation={onAddLocation}
        />
      }
      actions={
        <div className="rt-head-actions">
          <button type="button" className="o-btn o-btn-quiet" onClick={onEdit}>
            <GearSixIcon aria-hidden />
            <span className="rt-t">{t("ranks.configure")}</span>
          </button>
          {onAdd ? (
            <button
              type="button"
              className="o-btn o-btn-primary"
              onClick={onAdd}
            >
              <PlusIcon aria-hidden />
              <span className="rt-t">{t("ranks.add_keywords")}</span>
            </button>
          ) : null}
        </div>
      }
    />
  );
}

function RankTrackingCrumb({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  return (
    <Link
      className="o-crumb-link"
      to="/p/$projectId/rank-tracking"
      params={{ projectId }}
    >
      {t("ranks.title")}
    </Link>
  );
}

const USUAL_CHECK_MS = 60 * 60_000;

/**
 * An estimate, not a measure: the bar follows the time since the check
 * started against how long one usually takes, and stops short of full.
 */
function CheckProgress({ startedAt }: { startedAt: string }) {
  const { t } = useLocale();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const elapsed = now - parseDbTimestamp(startedAt).getTime();
  const share = Math.min(0.95, Math.max(0.03, elapsed / USUAL_CHECK_MS));
  return (
    <span
      className="rt-progress"
      role="progressbar"
      aria-label={t("ranks.details.rank_check_progress_est")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
      style={cssVars({ "--p": `${share * 100}%` })}
    />
  );
}

export function ControlBar({
  config,
  device,
  onDevice,
  comparePeriod,
  onCompare,
  comparing,
  run,
  isRunning,
  queued,
  lastCheckedAt,
  loading,
  canCheck,
  checkBusy,
  onCheck,
  hasKeywords,
}: {
  config: RankTrackingConfig;
  device: Device;
  onDevice: (device: Device) => void;
  comparePeriod: ComparePeriod;
  onCompare: (period: ComparePeriod) => void;
  comparing: boolean;
  run: ReturnType<typeof useRankRunPolling>;
  isRunning: boolean;
  /** The scheduled check is past its time and hasn't started. */
  queued: boolean;
  lastCheckedAt: string | null;
  /** Rankings still loading: no status to state yet. */
  loading: boolean;
  canCheck: boolean;
  checkBusy: boolean;
  onCheck: () => void;
  hasKeywords: boolean;
}) {
  const { locale, t } = useLocale();
  const compareOptions = COMPARE_OPTION_KEYS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));
  return (
    <div className="o-search o-lens rt-bar">
      {config.devices === "both" ? (
        <Seg
          label={t("ranks.filters.device")}
          value={device}
          onChange={onDevice}
          options={[
            {
              value: "desktop",
              label: (
                <>
                  <MonitorIcon aria-hidden />
                  <span className="rt-t">{t("ranks.desktop")}</span>
                </>
              ),
            },
            {
              value: "mobile",
              label: (
                <>
                  <DeviceMobileIcon aria-hidden />
                  <span className="rt-t">{t("ranks.mobile")}</span>
                </>
              ),
            },
          ]}
        />
      ) : (
        <span className="rt-bar-device">
          {device === "desktop" ? (
            <MonitorIcon aria-hidden />
          ) : (
            <DeviceMobileIcon aria-hidden />
          )}
          {device === "desktop"
            ? t("ranks.details.desktop_only")
            : t("ranks.details.mobile_only")}
        </span>
      )}
      <span className="o-vsep" aria-hidden />
      <span className="rt-bar-label" aria-hidden>
        {t("ranks.details.change_over")}
      </span>
      <Seg
        label={t("ranks.details.change_over")}
        value={comparePeriod}
        onChange={onCompare}
        options={compareOptions}
      />
      <span className="rt-bar-busy" aria-live="polite">
        {comparing ? (
          <Spinner size="xs" label={t("ranks.details.updating_changes")} />
        ) : null}
      </span>
      <span className="o-grow" />
      <span className="rt-run" role="status">
        {isRunning && run ? (
          <>
            {/* One sign per state: a spinner while it prepares, then the bar. */}
            {run.status === "pending" ? <Spinner size="xs" /> : null}
            <span>
              {run.status === "pending"
                ? t("ranks.details.preparing_check")
                : run.keywordsTotal === 1
                  ? t("ranks.details.checking_keywords_one")
                  : run.keywordsTotal
                    ? t("ranks.details.checking_keywords_many", {
                        count: run.keywordsTotal,
                      })
                    : t("ranks.details.checking_the_keywords")}
            </span>
            {run.status === "running" ? (
              <CheckProgress startedAt={run.startedAt} />
            ) : null}
          </>
        ) : loading ? null : (
          <>
            <span>
              {lastCheckedAt
                ? t("ranks.details.checked_date", {
                    date: shortDate(lastCheckedAt, locale),
                  })
                : t("ranks.details.not_checked_yet")}
            </span>
            {config.scheduleInterval !== "manual" && config.nextCheckAt ? (
              <span className="rt-run-next">
                {queued
                  ? t("ranks.details.queued_since_inline", {
                      time: formatNextCheck(config.nextCheckAt),
                    })
                  : t("ranks.details.next_inline", {
                      time: formatNextCheck(config.nextCheckAt),
                    })}
              </span>
            ) : null}
          </>
        )}
      </span>
      {canCheck ? (
        <>
          <span className="o-vsep rt-check-sep" aria-hidden />
          <button
            type="button"
            className="o-btn o-btn-quiet rt-check"
            disabled={checkBusy || !hasKeywords}
            onClick={onCheck}
            title={
              hasKeywords ? undefined : t("ranks.details.add_keywords_first")
            }
          >
            <ArrowClockwiseIcon aria-hidden />
            <span className="rt-t">{t("ranks.details.check_now")}</span>
          </button>
        </>
      ) : null}
    </div>
  );
}

/** The tracker page's shape while its settings load, so nothing jumps after. */
export function TrackerLoading({ projectId }: { projectId: string }) {
  return (
    <PageFrame
      head={<TrackerHeadShell projectId={projectId} />}
      band={
        <div className="o-search o-lens rt-bar" aria-hidden>
          <span
            className="o-ghost"
            style={{ width: 180, height: 10, marginLeft: 12 }}
          />
        </div>
      }
    >
      <OverviewSkeleton />
    </PageFrame>
  );
}

/** The head while the tracker loads. */
export function TrackerHeadShell({ projectId }: { projectId: string }) {
  return (
    <PageHead
      parent={<RankTrackingCrumb projectId={projectId} />}
      title={<span className="o-ghost" style={{ width: 160, height: 12 }} />}
    />
  );
}

export function OverviewSkeleton() {
  return (
    <section
      className="o-panel o-overview o-thick o-cast rt-overview"
      aria-hidden
    >
      <div className="o-ov-main">
        <div className="o-ov-top">
          <div className="o-ov-head">
            <span className="o-ghost" style={{ width: 200, height: 14 }} />
          </div>
          <span className="o-ghost" style={{ width: 360, marginTop: 14 }} />
          <div className="o-metrics">
            {[44, 52, 60, 56].map((width, index) => (
              <div key={index} className="o-metric">
                <span className="o-ghost" style={{ width: 64, height: 6 }} />
                <span
                  className="o-ghost"
                  style={{ width, height: 14, marginTop: 14 }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="o-trend-wrap">
          <div className="o-sub-head">
            <span className="o-ghost" style={{ width: 140 }} />
          </div>
          <div className="rt-dist rt-dist-ghost">
            <div className="rt-dist-plot">
              {Array.from({ length: 12 }, (_, index) => (
                <div key={index} className="rt-dist-col">
                  <span
                    className="o-ghost rt-dist-bar"
                    style={{ height: "88%" }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="o-serp rt-movers">
        <div className="o-sub-head">
          <span className="o-ghost" style={{ width: 110 }} />
        </div>
        <div className="o-serp-body">
          {[70, 54, 62, 48, 58].map((width, index) => (
            <div key={index} className="o-serp-ghost">
              <span className="o-ghost" style={{ width: 18 }} />
              <span className="o-ghost" style={{ width: 0 }} />
              <span className="o-ghost" style={{ width: `${width}%` }} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
