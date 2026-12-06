import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { WarningIcon, ArrowSquareOutIcon, XIcon } from "@phosphor-icons/react";
import { Seg } from "@/client/components/optic";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/client/components/ui/dialog";
import { parseDbTimestamp } from "@/client/lib/db-timestamp";
import { useLocale } from "@/client/lib/i18n";
import { getRankKeywordHistory } from "@/serverFunctions/rank-tracking";
import { googleSerpUrl } from "@/shared/google-serp-url";
import type {
  RankTrackingConfig,
  RankTrackingRow,
} from "@/types/schemas/rank-tracking";
import { MoveBadge, PositionValue } from "./cells";
import { PositionChart, type PositionPoint } from "./PositionChart";
import { buildHistoryRows, CheckList, type HistoryRow } from "./HistoryChecks";
import {
  deviceLabel,
  longDate,
  marketLabel,
  movement,
  type Device,
} from "./positions";

const RANGE_OPTIONS = [
  { value: 30, labelKey: "ranks.details.days_30" },
  { value: 90, labelKey: "ranks.details.days_90" },
  { value: 730, labelKey: "common.all" },
] as const;

/**
 * One keyword's positions over time, on both devices when the tracker checks
 * both: where it is now, a chart with 1 at the top, and every check as a row.
 */
export function KeywordHistoryDialog({
  row,
  config,
  projectId,
  onClose,
}: {
  row: RankTrackingRow | null;
  config: RankTrackingConfig;
  projectId: string;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={row !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="o-area-rank-tracking rt-dialog rt-history gap-0 p-0 sm:max-w-3xl"
      >
        {row ? (
          <HistoryBody
            key={row.trackingKeywordId}
            row={row}
            config={config}
            projectId={projectId}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function HistoryBody({
  row,
  config,
  projectId,
  onClose,
}: {
  row: RankTrackingRow;
  config: RankTrackingConfig;
  projectId: string;
  onClose: () => void;
}) {
  const { locale, t } = useLocale();
  const ranges = useMemo(
    () =>
      RANGE_OPTIONS.map((option) => ({
        value: option.value,
        label: t(option.labelKey),
      })),
    [t],
  );
  const [sinceDays, setSinceDays] = useState(730);
  const historyQuery = useQuery({
    queryKey: [
      "rankKeywordHistory",
      projectId,
      config.id,
      row.trackingKeywordId,
      sinceDays,
    ],
    queryFn: () =>
      getRankKeywordHistory({
        data: {
          projectId,
          configId: config.id,
          trackingKeywordId: row.trackingKeywordId,
          sinceDays,
        },
      }),
  });
  const points = useMemo(() => historyQuery.data ?? [], [historyQuery.data]);
  const trackedDevices: Device[] =
    config.devices === "both" ? ["desktop", "mobile"] : [config.devices];
  const chartPoints = useMemo<PositionPoint[]>(
    () =>
      points.map((point) => ({
        device: point.device,
        t: parseDbTimestamp(point.checkedAt).getTime(),
        position: point.position,
      })),
    [points],
  );
  const perDevice = Math.max(
    0,
    ...trackedDevices.map(
      (device) => points.filter((point) => point.device === device).length,
    ),
  );
  const historyRows = useMemo(() => buildHistoryRows(points), [points]);
  const market = marketLabel(config);

  const best = useMemo(() => {
    let top: { position: number; row: HistoryRow } | null = null;
    for (const r of historyRows) {
      if (r.position !== null && (!top || r.position < top.position))
        top = { position: r.position, row: r };
    }
    return top?.row ?? null;
  }, [historyRows]);

  return (
    <>
      <header className="rt-history-head">
        <div className="rt-history-title">
          <DialogTitle title={row.keyword}>{row.keyword}</DialogTitle>
          <DialogDescription>
            {config.domain} · {market}
          </DialogDescription>
        </div>
        <a
          className="o-btn o-btn-secondary o-sm"
          href={googleSerpUrl(row.keyword, {
            locationCode: config.locationCode,
            languageCode: config.languageCode,
            locationName: config.locationName ?? undefined,
          })}
          target="_blank"
          rel="noopener noreferrer"
          title={t("ranks.table_ext.open_on_google_title")}
        >
          <ArrowSquareOutIcon aria-hidden />
          {t("ranks.table_ext.open_on_google")}
        </a>
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm o-icon-btn"
          aria-label={t("common.close")}
          onClick={onClose}
        >
          <XIcon aria-hidden />
        </button>
      </header>

      <dl className="o-metrics rt-history-now">
        {trackedDevices.map((device) => (
          <div key={device} className="o-metric">
            <dt>
              {trackedDevices.length > 1
                ? t("ranks.details.device_now", {
                    device: deviceLabel(device, locale),
                  })
                : t("ranks.details.position_now")}
            </dt>
            <dd>
              <span className="o-v">
                <PositionValue result={row[device]} depth={config.serpDepth} />
              </span>
              <MoveBadge move={movement(row[device])} />
            </dd>
          </div>
        ))}
        <div className="o-metric">
          <dt>{t("ranks.details.best_in_range")}</dt>
          <dd>
            {best ? (
              <>
                <span className="o-v">{best.position}</span>
                <span className="o-u">
                  {trackedDevices.length > 1
                    ? `${deviceLabel(best.device, locale)}, `
                    : ""}
                  {longDate(best.checkedAt, locale)}
                </span>
              </>
            ) : (
              <span className="o-v o-nil">–</span>
            )}
          </dd>
        </div>
      </dl>

      <section className="rt-history-chart">
        <div className="o-sub-head">
          <h3 className="o-sub-title">
            {t("ranks.details.position_over_time")}
            {trackedDevices.length > 1 ? (
              <span className="rt-key">
                {trackedDevices.map((device) => (
                  <span key={device}>
                    <i data-device={device} />
                    {deviceLabel(device, locale)}
                  </span>
                ))}
              </span>
            ) : null}
          </h3>
          <Seg
            size="sm"
            label={t("ranks.details.time_range")}
            value={sinceDays}
            onChange={setSinceDays}
            options={ranges}
          />
        </div>
        {historyQuery.isPending ? (
          <div className="rt-pc rt-pc-ghost" aria-busy>
            <span className="o-ghost" />
          </div>
        ) : historyQuery.isError ? (
          <div className="o-chart-empty rt-chart-msg rt-pc-msg" role="alert">
            <span>
              <WarningIcon aria-hidden />
              {t("ranks.details.couldnt_load_kw_history")}{" "}
              <button
                type="button"
                className="rt-link"
                onClick={() => void historyQuery.refetch()}
              >
                {t("ui.error_boundary.try_again")}
              </button>
            </span>
          </div>
        ) : perDevice <= 1 ? (
          <div className="o-chart-empty rt-chart-msg rt-pc-msg">
            <span>
              {perDevice === 0
                ? sinceDays < 730
                  ? t("ranks.details.no_checks_in_range")
                  : t("ranks.details.not_checked_chart_start")
                : t("ranks.details.one_check_chart_line")}
            </span>
          </div>
        ) : (
          <PositionChart
            points={chartPoints}
            depth={config.serpDepth}
            devices={trackedDevices}
            label={t("ranks.details.google_position_over_time", {
              keyword: row.keyword,
            })}
          />
        )}
      </section>

      <CheckList
        rows={historyRows}
        devices={trackedDevices}
        depth={config.serpDepth}
        keyword={row.keyword}
      />
    </>
  );
}
