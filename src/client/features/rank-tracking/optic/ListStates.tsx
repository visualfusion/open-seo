import {
  WarningIcon,
  PlusIcon,
  ArrowClockwiseIcon,
  TrendUpIcon,
} from "@phosphor-icons/react";
import { Panel, Spinner } from "@/client/components/optic";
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

const SKELETON_WIDTHS = [46, 38, 54];

export function ListSkeleton() {
  return (
    <div className="o-tbl o-skeleton rt-list-skeleton" aria-busy>
      {SKELETON_WIDTHS.map((width, index) => (
        <div key={index} className="o-row">
          <span className="o-cell rt-domain">
            <span className="o-ghost" style={{ width: 16, height: 16 }} />
            <span className="o-ghost" style={{ width: `${width}%` }} />
          </span>
          <span className="o-cell">
            <span className="o-ghost" style={{ width: 96 }} />
          </span>
          <span className="o-cell">
            <span
              className="o-ghost"
              style={{ width: 28, marginLeft: "auto" }}
            />
          </span>
          <span className="o-cell">
            <span className="o-ghost" style={{ width: 72 }} />
          </span>
        </div>
      ))}
    </div>
  );
}

/** First visit: the action, then what rank tracking does in three steps. */
export function StartPanel({ onAddDomain }: { onAddDomain: () => void }) {
  const { t } = useLocale();
  return (
    <Panel className="rt-start" labelledBy="rt-start-title">
      <div className="o-msg">
        <span className="o-ic">
          <TrendUpIcon aria-hidden />
        </span>
        <h3 id="rt-start-title">{t("ranks.details.start_title")}</h3>
        <div className="o-actions">
          <button
            type="button"
            className="o-btn o-btn-primary"
            onClick={onAddDomain}
          >
            <PlusIcon aria-hidden />
            {t("ranks.add_domain")}
          </button>
        </div>
      </div>
      <ol className="rt-steps">
        <li>
          <span className="rt-step-n">1</span>
          <b>{t("ranks.details.step_1_title")}</b>
          <span>{t("ranks.details.step_1_desc")}</span>
        </li>
        <li>
          <span className="rt-step-n">2</span>
          <b>{t("ranks.details.step_2_title")}</b>
          <span>{t("ranks.details.step_2_desc")}</span>
        </li>
        <li>
          <span className="rt-step-n">3</span>
          <b>{t("ranks.details.step_3_title")}</b>
          <span>{t("ranks.details.step_3_desc")}</span>
        </li>
      </ol>
    </Panel>
  );
}
