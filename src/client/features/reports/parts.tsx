import { Link } from "@tanstack/react-router";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Spinner } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";

/** "Try again" for a failed load, with a spinner while it retries. */
export function RetryButton({
  pending,
  onClick,
}: {
  pending: boolean;
  onClick: () => void;
}) {
  const { t } = useLocale();
  return (
    <button
      type="button"
      className="o-btn o-btn-secondary o-sm"
      disabled={pending}
      onClick={onClick}
    >
      {pending ? <Spinner size="xs" /> : <ArrowClockwiseIcon aria-hidden />}
      {t("ui.error_boundary.try_again")}
    </button>
  );
}

/** "Reports ›": the way back to the reports list. */
export function ReportsCrumb({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  return (
    <Link
      className="o-crumb-link"
      to="/p/$projectId/reports"
      params={{ projectId }}
    >
      {t("reports.back_to_reports")}
    </Link>
  );
}
