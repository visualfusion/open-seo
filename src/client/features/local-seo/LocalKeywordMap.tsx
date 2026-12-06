import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  WarningIcon,
  ClockCounterClockwiseIcon,
  ArrowClockwiseIcon,
} from "@phosphor-icons/react";
import {
  getLocalScan,
  type getLocalTracker,
} from "@/serverFunctions/local-seo";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { fmtInt } from "@/client/components/optic";
import {
  buildLocalGrid,
  isLocalScanActive,
  LocalPointStatus,
} from "@/shared/local-seo";
import { formatLocalAreaLabel } from "./localAreas";
import { checkTime, plural } from "./LocalParts";
import {
  LocalRankGrid,
  RankLegend,
  type LocalGridDisplayPoint,
} from "./LocalRankGrid";
import {
  LocalPointResults,
  PointColumn,
  PointGhostRows,
  PointMessage,
} from "./LocalPointResults";
import { useDistanceUnit } from "./useDistanceUnit";
import type { LocalSeoSearch } from "@/types/schemas/local-seo-search";

type TrackerData = Awaited<ReturnType<typeof getLocalTracker>>;
type Scan = TrackerData["scans"][number];

/**
 * The keyword in focus: how it ranks across the area at a glance, the grid on
 * the map, and who Google listed at the picked point. It follows the row picked
 * in the keywords table, like Keyword Research's overview.
 */
export function LocalKeywordMap({
  projectId,
  data,
  keyword,
  selectedScan,
  historical,
  failedCheck,
  search,
  onSearchChange,
  onCheck,
  onManageKeywords,
}: {
  projectId: string;
  data: TrackerData;
  keyword: TrackerData["keywords"][number] | undefined;
  selectedScan: Scan | undefined;
  /** An older check is open, not the keyword's latest. */
  historical: boolean;
  /** The newest check failed, so an earlier one is shown. */
  failedCheck: TrackerData["checks"][number] | null;
  search: LocalSeoSearch;
  onSearchChange: (search: LocalSeoSearch) => void;
  /** Opens the cost confirmation; null while a check can't start. */
  onCheck: (() => void) | null;
  onManageKeywords: (() => void) | null;
}) {
  const { locale, t } = useLocale();
  const { tracker, estimate } = data;
  const unit = useDistanceUnit();
  const query = useQuery({
    queryKey: ["localSeo", projectId, "scan", selectedScan?.id],
    queryFn: () =>
      getLocalScan({ data: { projectId, scanId: selectedScan!.id } }),
    enabled: Boolean(selectedScan),
    refetchInterval: (state) =>
      state.state.data && isLocalScanActive(state.state.data.scan.status)
        ? 4000
        : false,
  });
  const scanData = query.data;
  const points: LocalGridDisplayPoint[] =
    scanData?.points ??
    buildLocalGrid(tracker, tracker.gridSize, tracker.spacingKm).map(
      (point) => ({
        ...point,
        id: `${point.row}-${point.col}`,
        status: LocalPointStatus.Pending,
        rank: null,
        resultsCount: null,
      }),
    );
  // Points are in row-major order around an odd-width grid.
  const middle = points[Math.floor(points.length / 2)];
  const point = points.find((row) => row.id === search.point) ?? middle;
  const preview = !scanData;
  const summary = selectedScan?.summary;

  return (
    <section
      className="o-panel o-overview o-ls-ov o-thick o-cast"
      aria-labelledby="ls-kw-title"
    >
      <div className="o-ov-main">
        <div className="o-ov-top">
          <div className="o-ov-head">
            <h2 id="ls-kw-title" title={keyword?.keyword}>
              {keyword ? keyword.keyword : t("local_seo.search_area")}
            </h2>
            <CheckTag
              areaLabel={
                keyword ? null : formatLocalAreaLabel(tracker, unit, t)
              }
              scan={selectedScan}
              historical={historical}
            />
            <span className="o-grow" />
            {historical && keyword ? (
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm"
                onClick={() =>
                  onSearchChange({ view: search.view, keyword: keyword.id })
                }
              >
                {t("local_seo.map.back_to_latest")}
              </button>
            ) : null}
          </div>
          {failedCheck && !historical ? (
            <p className="o-notice">
              <WarningIcon aria-hidden />
              <span>
                {failedCheck.error ??
                  t("local_seo.check_returned_no_rankings", {
                    date: checkTime(failedCheck.createdAt, locale),
                  })}{" "}
                {selectedScan
                  ? t("local_seo.results_from_date", {
                      date: checkTime(selectedScan.createdAt, locale),
                    })
                  : null}
              </span>
            </p>
          ) : null}
          {scanData?.scan.error ? (
            <p className="o-error-strip o-ls-strip">
              <WarningIcon aria-hidden />
              <span>{scanData.scan.error}</span>
            </p>
          ) : null}
          {query.isError ? (
            <p className="o-error-strip o-ls-strip" role="alert">
              <WarningIcon aria-hidden />
              <span>
                {getStandardErrorMessage(
                  query.error,
                  t("local_seo.couldnt_load_check_results"),
                )}
              </span>
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm"
                disabled={query.isFetching}
                onClick={() => void query.refetch()}
              >
                <ArrowClockwiseIcon aria-hidden />
                {t("ui.error_boundary.try_again")}
              </button>
            </p>
          ) : null}
          {/* Once any check has run, every keyword keeps the numbers' row, so
              switching to one without results doesn't move the map. */}
          {keyword && data.scans.length ? (
            <ScanMetrics
              summary={summary}
              running={Boolean(
                selectedScan && isLocalScanActive(selectedScan.status),
              )}
            />
          ) : null}
        </div>
        <div className="o-ls-map-sec">
          <div className="o-sub-head">
            <h3 className="o-sub-title">
              {preview && !selectedScan
                ? t(
                    points.length === 1
                      ? "local_seo.search_points_one"
                      : "local_seo.search_points_many",
                    { count: points.length },
                  )
                : t("local_seo.rank_at_each_point")}
            </h3>
            {preview && !selectedScan ? null : (
              <RankLegend points={preview ? [] : points} />
            )}
          </div>
          <LocalRankGrid
            projectId={projectId}
            points={points}
            selectedPointId={point?.id}
            preview={preview}
            live={Boolean(scanData && isLocalScanActive(scanData.scan.status))}
            onSelect={(pointId) => {
              if (selectedScan && keyword)
                onSearchChange({
                  ...search,
                  keyword: keyword.id,
                  scan: selectedScan.id,
                  point: pointId,
                });
            }}
          />
        </div>
      </div>
      {!keyword ? (
        <PointColumn>
          <PointMessage
            title={t("local_seo.add_keywords_to_check")}
            actions={
              onManageKeywords ? (
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={onManageKeywords}
                >
                  {t("local_seo.keywords_table.add_keywords")}
                </button>
              ) : null
            }
          >
            {t("local_seo.enter_customer_searches")}
          </PointMessage>
        </PointColumn>
      ) : !selectedScan ? (
        <PointColumn>
          <PointMessage
            title={t("local_seo.no_rankings_yet")}
            actions={
              onCheck ? (
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={onCheck}
                >
                  {t("local_seo.check_rankings")}
                </button>
              ) : null
            }
          >
            {t("local_seo.no_rankings_explain", {
              points: estimate.points,
              searches: plural(
                estimate.searches,
                t("local_seo.search_singular"),
                t("local_seo.search_plural"),
                locale,
              ),
            })}
          </PointMessage>
        </PointColumn>
      ) : scanData && point ? (
        <LocalPointResults
          point={point}
          results={scanData.results.filter(
            (result) => result.pointId === point.id,
          )}
          cid={tracker.cid}
          placeId={tracker.placeId}
          center={middle}
          businessTitle={tracker.title}
        />
      ) : (
        <PointColumn>
          {query.isError ? (
            <PointMessage title={t("local_seo.results_didnt_load")}>
              {t("local_seo.try_again_above")}
            </PointMessage>
          ) : (
            <PointGhostRows />
          )}
        </PointColumn>
      )}
    </section>
  );
}

/** When the map's check ran, or the area when there is nothing to check. */
function CheckTag({
  areaLabel,
  scan,
  historical,
}: {
  areaLabel: string | null;
  scan: Scan | undefined;
  historical: boolean;
}) {
  const { locale, t } = useLocale();
  if (areaLabel) return <span className="o-tag">{areaLabel}</span>;
  if (!scan)
    return <span className="o-tag">{t("local_seo.map.not_checked_yet")}</span>;
  // The head's meter is the check's one progress sign; this only says why
  // the numbers aren't final yet.
  if (isLocalScanActive(scan.status))
    return <span className="o-tag">{t("local_seo.checking_now")}</span>;
  return (
    <span className="o-tag">
      {historical ? (
        <ClockCounterClockwiseIcon aria-hidden className="o-ls-tag-ic" />
      ) : null}
      {historical
        ? t("local_seo.earlier_check")
        : t("local_seo.latest_results")}{" "}
      · {checkTime(scan.createdAt, locale)}
    </span>
  );
}

/** The keyword's three numbers for this check, or dashes until it has some. */
function ScanMetrics({
  summary: scanSummary,
  running,
}: {
  summary: Scan["summary"];
  /** The numbers so far, from the points searched until now. */
  running: boolean;
}) {
  const { t } = useLocale();
  // Before its first point finishes, a running check has no numbers yet.
  const summary = scanSummary?.completed ? scanSummary : null;
  return (
    <dl className="o-metrics">
      <Metric
        label={t("local_seo.average_rank")}
        value={summary?.averageRank?.toFixed(1)}
        unit={summary?.averageRank == null ? null : t("local_seo.where_found")}
      />
      <Metric
        label={t("local_seo.in_top_3")}
        value={summary?.top3Percent == null ? null : `${summary.top3Percent}%`}
        unit={summary?.top3Percent == null ? null : t("local_seo.of_points")}
      />
      <Metric
        label={t("local_seo.found_at")}
        value={summary ? fmtInt(summary.found) : null}
        unit={
          summary
            ? running
              ? t("local_seo.of_n_so_far", { count: fmtInt(summary.completed) })
              : t(
                  summary.completed === 1
                    ? "local_seo.of_n_points_one"
                    : "local_seo.of_n_points_many",
                  { count: summary.completed },
                )
            : null
        }
      />
    </dl>
  );
}

function Metric({
  label,
  value,
  unit,
}: {
  label: string;
  value: string | null | undefined;
  unit?: ReactNode;
}) {
  return (
    <div className="o-metric">
      <dt>{label}</dt>
      <dd>
        <span className={value == null ? "o-v o-nil" : "o-v"}>
          {value ?? "–"}
        </span>
        {unit ? <span className="o-u">{unit}</span> : null}
      </dd>
    </div>
  );
}
