import {
  WarningIcon,
  PlusIcon,
  ArrowClockwiseIcon,
  TrendUpIcon,
} from "@phosphor-icons/react";
import {
  Panel,
  SectionMessage,
  Spinner,
  StartSteps,
} from "@/client/components/optic";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { useCreditBalance } from "@/client/features/billing/useCreditBalance";
import { useLocale } from "@/client/lib/i18n";
import { Notice } from "./cells";

export function RetryButton({
  busy,
  onClick,
}: {
  busy: boolean;
  onClick: () => void;
}) {
  const { t } = useLocale();
  return (
    <button
      type="button"
      className="o-btn o-btn-secondary o-sm"
      disabled={busy}
      onClick={onClick}
    >
      {busy ? <Spinner size="xs" /> : <ArrowClockwiseIcon aria-hidden />}
      {t("ui.error_boundary.try_again")}
    </button>
  );
}

/** A spent auto-reload budget holds credits back, so it isn't "out of credits". */
export function CreditsSkipNotice({ count }: { count: number }) {
  const { t } = useLocale();
  const { autoReloadState } = useCreditBalance();
  const reason =
    autoReloadState === "budget_spent"
      ? t("ranks.details.budget_spent_reason")
      : t("ranks.details.out_of_credits_reason");
  return (
    <Notice
      tone="warn"
      icon={WarningIcon}
      title={t(
        count === 1
          ? "ranks.details.scheduled_checks_skipped_one"
          : "ranks.details.scheduled_checks_skipped_many",
        { count },
      )}
      action={<GetCreditsButton />}
    >
      {t("ranks.details.because_reason", { reason })}
    </Notice>
  );
}

/** First visit: the action, then what rank tracking does in three steps. */
export function StartPanel({ onAddDomain }: { onAddDomain: () => void }) {
  const { t } = useLocale();
  return (
    <Panel labelledBy="rt-start-title">
      <SectionMessage
        size="page"
        icon={TrendUpIcon}
        title={t("ranks.details.start_title")}
        titleId="rt-start-title"
        actions={
          <button
            type="button"
            className="o-btn o-btn-primary"
            onClick={onAddDomain}
          >
            <PlusIcon aria-hidden />
            {t("ranks.add_domain")}
          </button>
        }
      />
      <StartSteps
        steps={[
          {
            title: t("ranks.details.step_1_title"),
            body: t("ranks.details.step_1_desc"),
          },
          {
            title: t("ranks.details.step_2_title"),
            body: t("ranks.details.step_2_desc"),
          },
          {
            title: t("ranks.details.step_3_title"),
            body: t("ranks.details.step_3_desc"),
          },
        ]}
      />
    </Panel>
  );
}
