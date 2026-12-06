import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { WarningIcon } from "@phosphor-icons/react";
import { Favicon, fmtInt, Seg } from "@/client/components/optic";
import { getErrorCode } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { getDashboardBacklinks } from "@/serverFunctions/dashboard";
import {
  ExternalPage,
  formatSeenDay,
  Freshness,
  PanelError,
  pathOf,
} from "./parts";
import { SiteTable, type TableColumn, type TableFilter } from "./SiteTable";

type Kind = "new" | "lost" | "all";

type Backlink = Awaited<
  ReturnType<typeof getDashboardBacklinks>
>["value"][number];

const RANK_STOPS = [0, 50, 100, 200, 300, 400, 500, 600, 800, 1000];
const SPAM_STOPS = [0, 10, 20, 30, 40, 50, 60, 80, 100];

/** Links to the website: new this week, lost, and still active. */
export function DashboardBacklinks({
  projectId,
  domain,
}: {
  projectId: string;
  domain: string;
}) {
  const { t } = useLocale();
  const [kind, setKind] = useState<Kind>("new");
  const kinds: { value: Kind; label: string }[] = [
    { value: "new", label: t("dashboard.details.new_this_week") },
    { value: "lost", label: t("dashboard.details.lost_links") },
    { value: "all", label: t("dashboard.details.active_links") },
  ];
  const descriptions: Record<Kind, string> = {
    new: t("dashboard.details.backlinks_desc_new"),
    lost: t("dashboard.details.backlinks_desc_lost"),
    all: t("dashboard.details.backlinks_desc_all"),
  };
  const query = useQuery({
    queryKey: ["dashboardBacklinks", projectId, domain, kind],
    queryFn: () => getDashboardBacklinks({ data: { projectId, kind } }),
    staleTime: 86400_000,
    retry: false,
  });
  const outOfCredits = getErrorCode(query.error) === "INSUFFICIENT_CREDITS";
  const dateLabel =
    kind === "lost"
      ? t("dashboard.details.last_checked")
      : t("dashboard.details.first_found");
  const dateOf = (row: Backlink) =>
    (kind === "lost" ? row.lastSeen : row.firstSeen) ?? null;

  const columns: TableColumn<Backlink>[] = [
    {
      id: "urlFrom",
      header: t("dashboard.cards.referring_page"),
      width: "minmax(160px, 1.2fr)",
      cell: (row) => (
        <span className="o-kw">
          <Favicon domain={row.domainFrom ?? row.urlFrom ?? ""} />
          <ExternalPage url={row.urlFrom} label={row.domainFrom} />
        </span>
      ),
      sortValue: (row) => row.domainFrom ?? row.urlFrom ?? "",
    },
    {
      id: "anchor",
      header: t("dashboard.cards.anchor"),
      width: "minmax(120px, 1fr)",
      hideBelow: 640,
      cell: (row) =>
        row.anchor ? (
          <span className="o-dash-anchor" title={row.anchor}>
            {row.anchor}
          </span>
        ) : (
          <span className="o-nil">–</span>
        ),
    },
    {
      id: "urlTo",
      header: t("integrations.dashboard_ext.backlinks_tab.target"),
      width: "minmax(140px, 1fr)",
      hideBelow: 820,
      cell: (row) => <ExternalPage url={row.urlTo} label={pathOf(row.urlTo)} />,
    },
    {
      id: "follow",
      header: t("dashboard.details.link_type"),
      width: "96px",
      hideBelow: 960,
      cell: (row) =>
        row.isDofollow == null ? (
          <span className="o-nil">–</span>
        ) : row.isDofollow ? (
          t("dashboard.details.follow")
        ) : (
          <span className="o-dash-quiet-cell">
            {t("dashboard.details.nofollow")}
          </span>
        ),
    },
    {
      id: "domainFromRank",
      header: t("dashboard.details.domain_rank"),
      width: "112px",
      align: "end",
      hideBelow: 520,
      help: t("dashboard.details.domain_rank_help"),
      cell: (row) => fmtInt(row.domainFromRank),
      sortValue: (row) => row.domainFromRank,
    },
    {
      id: "spamScore",
      header: t("dashboard.details.spam_score"),
      width: "104px",
      align: "end",
      hideBelow: 760,
      help: t("dashboard.details.spam_score_help"),
      cell: (row) => fmtInt(row.spamScore),
      sortValue: (row) => row.spamScore,
    },
    {
      id: "date",
      header: dateLabel,
      width: "116px",
      align: "end",
      cell: (row) => {
        const date = dateOf(row);
        return date ? (
          <span title={date.slice(0, 10)}>{formatSeenDay(date)}</span>
        ) : (
          <span className="o-nil">–</span>
        );
      },
      sortValue: (row) => dateOf(row) ?? "",
    },
  ];
  const filters: TableFilter<Backlink>[] = [
    {
      id: "urlFrom",
      label: t("dashboard.cards.referring_page"),
      kind: "text",
      get: (row) => `${row.domainFrom ?? ""} ${row.urlFrom ?? ""}`,
      placeholder: t("dashboard.details.filter_referring_placeholder"),
    },
    {
      id: "anchor",
      label: t("dashboard.details.anchor_text"),
      kind: "text",
      get: (row) => row.anchor ?? "",
      placeholder: t("dashboard.details.filter_anchor_placeholder"),
    },
    {
      id: "urlTo",
      label: t("integrations.dashboard_ext.backlinks_tab.target"),
      kind: "text",
      get: (row) => row.urlTo ?? "",
      placeholder: "/pricing",
    },
    {
      id: "domainFromRank",
      label: t("dashboard.details.domain_rank"),
      kind: "range",
      get: (row) => row.domainFromRank,
      stops: RANK_STOPS,
      format: (n) => fmtInt(n),
      presets: [
        { label: "100+", min: "100", max: "" },
        { label: "300+", min: "300", max: "" },
      ],
    },
    {
      id: "spamScore",
      label: t("dashboard.details.spam_score"),
      kind: "range",
      get: (row) => row.spamScore,
      stops: SPAM_STOPS,
      format: (n) => String(n),
      presets: [
        { label: t("dashboard.details.under_30"), min: "", max: "29" },
        { label: "30+", min: "30", max: "" },
      ],
    },
    {
      id: "follow",
      label: t("dashboard.details.link_type"),
      kind: "choice",
      get: (row) =>
        row.isDofollow == null ? "" : row.isDofollow ? "follow" : "nofollow",
      options: [
        { value: "follow", label: t("dashboard.details.follow") },
        { value: "nofollow", label: t("dashboard.details.nofollow") },
      ],
    },
  ];

  return (
    <SiteTable
      label={t("dashboard.cards.backlinks")}
      noun={{
        one: t("dashboard.details.noun_link_one"),
        many: t("dashboard.details.noun_link_many"),
      }}
      resetKey={kind}
      views={
        <Seg
          size="sm"
          label={t("dashboard.details.backlink_list")}
          value={kind}
          onChange={setKind}
          options={kinds}
        />
      }
      description={
        <>
          {descriptions[kind]}
          {query.data ? <Freshness {...query.data} /> : null}
        </>
      }
      rows={query.data?.value ?? []}
      columns={columns}
      getRowId={(row) =>
        `${row.urlFrom ?? ""}\u0000${row.urlTo ?? ""}\u0000${row.anchor ?? ""}`
      }
      filters={filters}
      initialSort={{ field: "date", dir: "desc" }}
      isLoading={query.isPending}
      error={
        query.isError ? (
          outOfCredits ? (
            <div className="o-msg o-msg-divider" role="alert">
              <span className="o-ic o-warn">
                <WarningIcon aria-hidden />
              </span>
              <h3>{t("dashboard.details.out_of_credits")}</h3>
              <p>{t("dashboard.details.backlinks_credits_desc")}</p>
              <div className="o-actions">
                <GetCreditsButton />
              </div>
            </div>
          ) : (
            <PanelError
              title={t("dashboard.details.could_not_load_backlinks")}
              error={query.error}
              icon={WarningIcon}
              retrying={query.isFetching}
              onRetry={() => void query.refetch()}
            />
          )
        ) : null
      }
      empty={{
        title:
          kind === "new"
            ? t("dashboard.details.no_new_backlinks_this_week")
            : kind === "lost"
              ? t("dashboard.details.no_lost_backlinks_found")
              : t("dashboard.details.no_active_backlinks_found_yet"),
      }}
    />
  );
}
