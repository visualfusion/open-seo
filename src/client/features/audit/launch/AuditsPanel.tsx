import { AuditTrigger } from "@/shared/audit-schedule";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  ArrowClockwiseIcon,
  CaretRightIcon,
  FileMagnifyingGlassIcon,
  GaugeIcon,
  LinkBreakIcon,
  ScanIcon,
  TextTIcon,
  TrashIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import {
  ConfirmAction,
  DataGrid,
  fmtInt,
  type GridColumn,
  PanelHead,
  SectionMessage,
  Spinner,
} from "@/client/components/optic";
import type { getAuditHistory } from "@/serverFunctions/audit";
import { AuditStatus } from "@/shared/audit-status";
import {
  extractHostname,
  extractPathname,
  formatStartedAt,
} from "@/client/features/audit/shared";
import { AuditStatusLabel, errorText } from "@/client/features/audit/display";
import { useLocale } from "@/client/lib/i18n";

type AuditHistory = Awaited<ReturnType<typeof getAuditHistory>>;
type AuditRow = AuditHistory[number];

/** Past and running audits of this project, newest first. */
export function AuditsPanel({
  projectId,
  historyQuery,
  onDelete,
}: {
  projectId: string;
  historyQuery: UseQueryResult<AuditHistory>;
  onDelete: (auditId: string) => void;
}) {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<AuditRow | null>(null);

  if (historyQuery.isError) {
    return (
      <section className="o-panel o-thick o-cast">
        <SectionMessage
          icon={WarningIcon}
          tone="bad"
          title={t("audit.details.optic.could_not_load_audits")}
          actions={
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              disabled={historyQuery.isFetching}
              onClick={() => void historyQuery.refetch()}
            >
              {historyQuery.isFetching ? (
                <Spinner size="xs" />
              ) : (
                <ArrowClockwiseIcon aria-hidden />
              )}
              {t("ui.error_boundary.try_again")}
            </button>
          }
        >
          {errorText(
            historyQuery.error,
            t("audit.details.optic.something_went_wrong_retry"),
          )}
        </SectionMessage>
      </section>
    );
  }

  // Loading is the table itself with ghost rows (DataGrid `loading`).
  const loading = historyQuery.isPending;
  const audits = historyQuery.data ?? [];
  if (!loading && audits.length === 0) return <FirstAudit />;

  const columns: GridColumn<AuditRow>[] = [
    {
      id: "site",
      header: t("audit.details.optic.col_site"),
      // Small enough that Site, Status and the row actions fit at 390px.
      width: "minmax(140px, 1fr)",
      cell: (audit) => {
        const path = extractPathname(audit.startUrl);
        return (
          <span className="o-audit-origin">
            <span className="o-site" title={audit.startUrl}>
              <b>{extractHostname(audit.startUrl)}</b>
              {path && path !== "/" ? <span>{path}</span> : null}
            </span>
            {audit.trigger === AuditTrigger.Scheduled ? (
              <span className="o-badge">Scheduled</span>
            ) : null}
          </span>
        );
      },
    },
    {
      id: "status",
      header: t("common.status"),
      width: "120px",
      cell: (audit) => <AuditStatusLabel status={audit.status} />,
    },
    {
      id: "pages",
      header: t("audit.pages"),
      width: "112px",
      align: "end",
      hideBelow: 460,
      cell: (audit) =>
        audit.status === AuditStatus.Running ? (
          <span className="o-tnum">
            {fmtInt(audit.pagesCrawled)}
            <span className="o-of"> / {fmtInt(audit.pagesTotal)}</span>
          </span>
        ) : (
          fmtInt(audit.pagesTotal || audit.pagesCrawled)
        ),
    },
    {
      id: "lighthouse",
      header: t("audit.phases.lighthouse"),
      help: t("audit.details.optic.col_lh_help"),
      width: "112px",
      hideBelow: 640,
      cell: (audit) => <YesNo value={audit.ranLighthouse} />,
    },
    {
      id: "javascript",
      header: t("audit.render_javascript"),
      help: t("audit.details.optic.col_js_help"),
      width: "148px",
      hideBelow: 720,
      cell: (audit) => <YesNo value={audit.renderedJavaScript} />,
    },
    {
      id: "started",
      header: t("audit.details.optic.col_started"),
      width: "156px",
      align: "end",
      hideBelow: 520,
      cell: (audit) => (
        <span className="o-muted-cell o-tnum">
          {formatStartedAt(audit.startedAt, locale)}
        </span>
      ),
    },
  ];

  return (
    <section
      className="o-panel o-results o-thick o-cast"
      aria-labelledby="audits-title"
    >
      <PanelHead
        id="audits-title"
        title={t("audit.details.optic.audits_heading")}
        count={loading ? undefined : fmtInt(audits.length)}
      />
      <DataGrid
        label={t("audit.details.optic.audits_heading")}
        columns={columns}
        rows={audits}
        getRowId={(audit) => audit.id}
        loading={loading}
        onRowOpen={(audit) =>
          void navigate({
            to: "/p/$projectId/audit",
            params: { projectId },
            search: { auditId: audit.id, tab: "issues" },
          })
        }
        actionsWidth="76px"
        rowActions={(audit) => (
          <>
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm o-icon-btn"
              aria-label={t("audit.details.optic.delete_audit_aria", {
                host: extractHostname(audit.startUrl),
              })}
              title={t("audit.history.delete_audit")}
              onClick={() => setDeleting(audit)}
            >
              <TrashIcon aria-hidden />
            </button>
            {/* Rows open the audit, so they show it like the tracker lists. */}
            <CaretRightIcon className="o-row-chev" aria-hidden />
          </>
        )}
      />
      <DeleteDialog
        audit={deleting}
        onClose={() => setDeleting(null)}
        onConfirm={(audit) => {
          onDelete(audit.id);
          setDeleting(null);
        }}
      />
    </section>
  );
}

function DeleteDialog({
  audit,
  onClose,
  onConfirm,
}: {
  audit: AuditRow | null;
  onClose: () => void;
  onConfirm: (audit: AuditRow) => void;
}) {
  const { locale, t } = useLocale();
  if (!audit) return null;
  const host = extractHostname(audit.startUrl);
  return (
    <ConfirmAction
      title={t("audit.details.optic.delete_audit_title")}
      confirmLabel={t("audit.history.delete_audit")}
      onClose={onClose}
      onConfirm={() => onConfirm(audit)}
    >
      {audit.status === AuditStatus.Running
        ? t("audit.details.optic.delete_running_desc", { host })
        : t("audit.details.optic.delete_done_desc", {
            host,
            date: formatStartedAt(audit.startedAt, locale),
          })}
    </ConfirmAction>
  );
}

const CHECKS = [
  {
    icon: LinkBreakIcon,
    titleKey: "audit.details.optic.check_broken_title",
    textKey: "audit.details.optic.check_broken_text",
  },
  {
    icon: TextTIcon,
    titleKey: "audit.details.optic.check_titles_title",
    textKey: "audit.details.optic.check_titles_text",
  },
  {
    icon: FileMagnifyingGlassIcon,
    titleKey: "audit.details.optic.check_indexing_title",
    textKey: "audit.details.optic.check_indexing_text",
  },
  {
    icon: ScanIcon,
    titleKey: "audit.details.optic.check_content_title",
    textKey: "audit.details.optic.check_content_text",
  },
  {
    icon: GaugeIcon,
    titleKey: "audit.details.optic.check_speed_title",
    textKey: "audit.details.optic.check_speed_text",
  },
];

/** Before the first audit: what one finds. The bar above is the action. */
function FirstAudit() {
  const { t } = useLocale();
  return (
    <section
      className="o-panel o-thick o-cast o-first"
      aria-labelledby="first-title"
    >
      <div className="o-sub-head">
        <h2 className="o-sub-title" id="first-title">
          {t("audit.details.optic.what_audit_checks")}
        </h2>
      </div>
      <ul className="o-checks">
        {CHECKS.map((check) => (
          <li key={check.titleKey}>
            <check.icon aria-hidden />
            <b>{t(check.titleKey)}</b>
            <span>{t(check.textKey)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function YesNo({ value }: { value: boolean }) {
  const { t } = useLocale();
  return value ? (
    t("audit.yes")
  ) : (
    <span className="o-muted-cell">{t("audit.details.optic.no")}</span>
  );
}
