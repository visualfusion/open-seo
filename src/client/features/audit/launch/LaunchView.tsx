import { ConfigureAuditSchedule } from "../AuditScheduleDialog";
import { AuditScheduleSummary } from "../AuditScheduleSummary";
import { useRef } from "react";
import {
  ConfirmAction,
  fmtInt,
  PageFrame,
  PageHead,
  usePageShortcuts,
} from "@/client/components/optic";
import { AuditsPanel } from "@/client/features/audit/launch/AuditsPanel";
import { LaunchBar } from "@/client/features/audit/launch/LaunchBar";
import { useLaunchController } from "@/client/features/audit/launch/useLaunchController";
import { useHostedPlanGate } from "@/client/features/billing/HostedPlanGate";
import { useLocale } from "@/client/lib/i18n";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import {
  RENDERING_COST_NOTE,
  renderingCostText,
} from "@/shared/audit-rendering";

type LaunchViewProps = {
  projectId: string;
  initialUrl: string;
  onAuditStarted: (auditId: string) => void;
};

/** The Site Audit home: start an audit, and the audits run so far. */
export function LaunchView({
  projectId,
  initialUrl,
  onAuditStarted,
}: LaunchViewProps) {
  const { t } = useLocale();
  // The plan only sets the page limit, so the form stays usable while the
  // plan loads. The server enforces the limit regardless.
  const isFreePlan = useHostedPlanGate() === "free";
  const controller = useLaunchController({
    projectId,
    initialUrl,
    isFreePlan,
    onAuditStarted,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  usePageShortcuts({ "/": () => inputRef.current?.focus() });

  return (
    <div className="o-area-audit">
      <PageFrame
        head={
          <PageHead
            title={t("audit.title")}
            actions={<ConfigureAuditSchedule projectId={projectId} />}
            description={t("audit.details.optic.launch_description")}
          />
        }
        band={<LaunchBar controller={controller} inputRef={inputRef} />}
      >
        <AuditScheduleSummary projectId={projectId} controller={controller} />
        <AuditsPanel
          projectId={projectId}
          historyQuery={controller.historyQuery}
          onDelete={controller.deleteAudit}
        />
      </PageFrame>
      <LargeCrawlDialog
        pages={controller.largeCrawlPages}
        renderJavaScript={controller.renderJavaScript}
        onConfirm={controller.confirmLargeCrawl}
        onClose={controller.cancelLargeCrawl}
      />
    </div>
  );
}

function LargeCrawlDialog({
  pages,
  renderJavaScript,
  onConfirm,
  onClose,
}: {
  pages: number | null;
  renderJavaScript: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  // Only hosted plans pay for rendering, so only they see a price.
  const priced = renderJavaScript && isHostedClientAuthMode();
  if (pages == null) return null;
  const pageCount = fmtInt(pages);
  return (
    <ConfirmAction
      className="o-area-audit-pop"
      title={t(
        priced
          ? "audit.render_up_to_title"
          : "audit.details.optic.crawl_up_to_title",
        { count: pageCount },
      )}
      confirmLabel={t("audit.start_audit")}
      tone="default"
      onClose={onClose}
      onConfirm={onConfirm}
      extra={
        priced ? (
          <p className="o-dialog-body o-dialog-cost">
            {renderingCostText(pages)}
          </p>
        ) : null
      }
    >
      {priced
        ? t("audit.details.optic.render_cost_desc", {
            note: RENDERING_COST_NOTE,
          })
        : t("audit.details.optic.large_audit_desc")}
    </ConfirmAction>
  );
}
