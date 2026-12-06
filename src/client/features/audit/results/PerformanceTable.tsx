import { useMemo, useState } from "react";
import { sort as sortBy } from "remeda";
import { useNavigate } from "@tanstack/react-router";
import {
  CaretRightIcon,
  MonitorIcon,
  MagnifyingGlassIcon,
  MagnifyingGlassMinusIcon,
  DeviceMobileIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  DataGrid,
  fmtInt,
  SectionMessage,
  type GridColumn,
  type GridSort,
} from "@/client/components/optic";
import {
  EMPTY_PERFORMANCE_FILTERS,
  filterPerformanceRows,
  isLighthouseFailure,
  type PerformanceFilters,
  type PerformanceRowData,
} from "@/client/features/audit/results/AuditResultsTableFilterLogic";
import type { AuditLighthouseRow } from "@/client/features/audit/results/types";
import { displayPath } from "@/client/features/audit/results/issueData";
import { fmtMs, Score } from "@/client/features/audit/display";
import { FilterChips } from "@/client/features/audit/results/filterParts";
import {
  chipsFor,
  PerformanceFilterSheet,
} from "@/client/features/audit/results/performanceFilters";
import { extractPathname } from "@/client/features/audit/shared";
import { useLocale } from "@/client/lib/i18n";

type SortValue = (row: PerformanceRowData) => string | number | null;

const SORT_VALUE: Record<string, SortValue> = {
  pagePath: (row) => row.pagePath,
  strategy: (row) => row.strategy,
  performanceScore: (row) => row.performanceScore,
  accessibilityScore: (row) => row.accessibilityScore,
  seoScore: (row) => row.seoScore,
  lcpMs: (row) => row.lcpMs,
  cls: (row) => row.cls,
  inpMs: (row) => row.inpMs,
  ttfbMs: (row) => row.ttfbMs,
};

/** Nulls (failed checks) sort last either way. */
function compare(
  a: PerformanceRowData,
  b: PerformanceRowData,
  sort: GridSort,
): number {
  const value = SORT_VALUE[sort.field] ?? SORT_VALUE.performanceScore;
  const left = value(a);
  const right = value(b);
  if (left == null && right == null) return 0;
  if (left == null) return 1;
  if (right == null) return -1;
  const order =
    typeof left === "number" && typeof right === "number"
      ? left - right
      : String(left).localeCompare(String(right));
  return sort.dir === "asc" ? order : -order;
}

/** Lighthouse checks: one row per page and device, worst first. */
export function PerformanceTable({
  auditId,
  projectId,
  lighthouse,
  canonicalHost,
}: {
  auditId: string;
  projectId: string;
  lighthouse: AuditLighthouseRow[];
  canonicalHost: string;
}) {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [filters, setFilters] = useState(EMPTY_PERFORMANCE_FILTERS);
  const [sort, setSort] = useState<GridSort>({
    field: "performanceScore",
    dir: "asc",
  });
  const rows = useMemo(
    () =>
      lighthouse.map((result) => ({
        ...result,
        pagePath: result.pageUrl ? extractPathname(result.pageUrl) : null,
      })),
    [lighthouse],
  );
  const visible = useMemo(
    () =>
      sortBy(filterPerformanceRows(rows, filters), (a, b) =>
        compare(a, b, sort),
      ),
    [rows, filters, sort],
  );
  const set = (patch: Partial<PerformanceFilters>) =>
    setFilters((current) => ({ ...current, ...patch }));
  const chips = chipsFor(filters, set, locale);
  const filtered = chips.length > 0 || filters.query.trim() !== "";
  const canOpen = (row: PerformanceRowData) =>
    Boolean(row.r2Key) && !isLighthouseFailure(row);

  const columns: GridColumn<PerformanceRowData>[] = [
    {
      id: "pagePath",
      header: t("audit.details.optic.page_singular_cap"),
      width: "minmax(160px, 1fr)",
      sortable: true,
      cell: (row) => (
        <span className="o-path" title={row.pageUrl ?? undefined}>
          {row.pageUrl ? displayPath(row.pageUrl, canonicalHost) : "–"}
        </span>
      ),
    },
    {
      id: "strategy",
      header: t("audit.filters.device"),
      width: "104px",
      sortable: true,
      cell: (row) => (
        <span className="o-device">
          {row.strategy === "mobile" ? (
            <DeviceMobileIcon aria-hidden />
          ) : (
            <MonitorIcon aria-hidden />
          )}
          {t(
            row.strategy === "mobile"
              ? "audit.filters.mobile"
              : "audit.filters.desktop",
          )}
        </span>
      ),
    },
    {
      id: "performanceScore",
      header: t("lighthouse.details.performance"),
      width: "112px",
      align: "end",
      sortable: true,
      cell: (row) =>
        isLighthouseFailure(row) ? (
          <span
            className="o-code"
            data-tone="bad"
            title={
              row.errorMessage ?? t("audit.details.optic.lh_no_scores_title")
            }
          >
            {t("audit.failed")}
          </span>
        ) : (
          <Score score={row.performanceScore} />
        ),
    },
    {
      id: "accessibilityScore",
      header: t("lighthouse.details.accessibility"),
      width: "112px",
      align: "end",
      sortable: true,
      hideBelow: 760,
      cell: (row) => <Score score={row.accessibilityScore} />,
    },
    {
      id: "seoScore",
      header: t("audit.filters.seo"),
      width: "72px",
      align: "end",
      sortable: true,
      hideBelow: 600,
      cell: (row) => <Score score={row.seoScore} />,
    },
    {
      id: "lcpMs",
      header: "LCP",
      help: t("audit.details.optic.lcp_help"),
      width: "80px",
      align: "end",
      sortable: true,
      hideBelow: 880,
      cell: (row) =>
        row.lcpMs ? (
          `${(row.lcpMs / 1000).toFixed(1)} s`
        ) : (
          <span className="o-nil">–</span>
        ),
    },
    {
      id: "cls",
      header: "CLS",
      help: t("audit.details.optic.cls_help"),
      width: "72px",
      align: "end",
      sortable: true,
      hideBelow: 960,
      cell: (row) =>
        row.cls != null ? row.cls.toFixed(3) : <span className="o-nil">–</span>,
    },
    {
      id: "inpMs",
      header: "INP",
      help: t("audit.details.optic.inp_help"),
      width: "80px",
      align: "end",
      sortable: true,
      hideBelow: 1040,
      cell: (row) =>
        row.inpMs ? fmtMs(row.inpMs) : <span className="o-nil">–</span>,
    },
    {
      id: "ttfbMs",
      header: "TTFB",
      help: t("audit.details.optic.ttfb_help"),
      width: "84px",
      align: "end",
      sortable: true,
      hideBelow: 1120,
      cell: (row) =>
        row.ttfbMs ? fmtMs(row.ttfbMs) : <span className="o-nil">–</span>,
    },
  ];

  const open = (row: PerformanceRowData) => {
    if (!canOpen(row)) return;
    void navigate({
      to: "/p/$projectId/audit/issues/$resultId",
      params: { projectId, resultId: row.id },
      search: { auditId, category: "performance" },
    });
  };

  return (
    <>
      <div className="o-tab-tools">
        <label className="o-field o-search-field">
          <MagnifyingGlassIcon aria-hidden />
          <input
            value={filters.query}
            placeholder={t("audit.details.optic.search_pages_placeholder")}
            aria-label={t("audit.details.optic.search_lh_aria")}
            onChange={(event) => set({ query: event.target.value })}
          />
          {filters.query ? (
            <button
              type="button"
              className="o-clear"
              aria-label={t("audit.details.optic.clear_search_aria")}
              onClick={() => set({ query: "" })}
            >
              <XIcon aria-hidden />
            </button>
          ) : null}
        </label>
        <FilterChips chips={chips} />
        <PerformanceFilterSheet
          rows={rows}
          filters={filters}
          hasChips={chips.length > 0}
          onApply={setFilters}
        />
        <span className="o-grow" />
        <span className="o-tools-count o-tnum">
          {filtered
            ? t("audit.details.optic.checks_filtered_count", {
                visible: fmtInt(visible.length),
                total: fmtInt(rows.length),
              })
            : t("audit.details.optic.checks_total_count", {
                total: fmtInt(rows.length),
              })}
        </span>
      </div>
      {visible.length === 0 ? (
        <SectionMessage
          icon={MagnifyingGlassMinusIcon}
          title={t("audit.details.optic.no_checks_match")}
          divider
          actions={
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              onClick={() => setFilters(EMPTY_PERFORMANCE_FILTERS)}
            >
              {t("audit.details.optic.clear_search_and_filters")}
            </button>
          }
        />
      ) : (
        <>
          <DataGrid
            label={t("audit.details.optic.lh_checks_aria")}
            columns={columns}
            rows={visible}
            getRowId={(row) => row.id}
            sort={sort}
            onSort={(field) =>
              setSort((current) =>
                current.field === field
                  ? { field, dir: current.dir === "asc" ? "desc" : "asc" }
                  : {
                      field,
                      dir:
                        field === "pagePath" || field.endsWith("Score")
                          ? "asc"
                          : "desc",
                    },
              )
            }
            onRowOpen={open}
            actionsWidth="96px"
            rowActions={(row) =>
              canOpen(row) ? (
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm"
                  onClick={() => open(row)}
                >
                  {t("audit.issues")}
                  <CaretRightIcon aria-hidden />
                </button>
              ) : null
            }
          />
          <footer className="o-res-foot">
            <span>
              {t("audit.details.optic.scores_legend_prefix")}{" "}
              <span className="o-score-key" data-band="good">
                {t("audit.details.optic.scores_legend_good")}
              </span>
              <span className="o-score-key" data-band="fair">
                {t("audit.details.optic.scores_legend_fair")}
              </span>
              <span className="o-score-key" data-band="poor">
                {t("audit.details.optic.scores_legend_poor")}
              </span>
            </span>
          </footer>
        </>
      )}
    </>
  );
}
