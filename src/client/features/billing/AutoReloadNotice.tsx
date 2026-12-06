import { useState } from "react";
import { toast } from "sonner";
import { Btn } from "@/client/components/optic";
import type { useCreditBalance } from "@/client/features/billing/useCreditBalance";
import { Note } from "@/client/features/settings/optic/layout";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { SUPPORT_EMAIL } from "@/client/lib/support";
import { createBillingPortalSession } from "@/serverFunctions/billing";
import {
  AUTO_RELOAD_CARD_FAILURE_REASONS,
  AUTO_RELOAD_MAX_MONTHLY_USD,
  BILLING_ROUTE,
} from "@/shared/billing";

type AutoReload = NonNullable<
  ReturnType<typeof useCreditBalance>["autoReload"]
>;
type AutoReloadState = ReturnType<typeof useCreditBalance>["autoReloadState"];

// What the one-click raise adds once the cycle's budget is spent.
const BUDGET_RAISE_STEP_USD = 50;

// Why a reload did not go through, in the customer's terms, for the reasons
// in AUTO_RELOAD_CARD_FAILURE_REASONS. Anything else is ours and gets support.
const CARD_FAILURE_KEYS: Record<string, string> = {
  charge_failed: "billing.details.card_charge_failed",
  suspended_after_failures: "billing.details.card_suspended",
  missing_payment_method: "billing.details.card_missing",
  payment_method_not_supported: "billing.details.card_not_supported",
  payment_method_delayed: "billing.details.card_delayed",
};

function formatDate(epochMs: number, locale: string) {
  return new Date(epochMs).toLocaleDateString(
    locale === "de" ? "de-DE" : undefined,
    {
      month: "short",
      day: "numeric",
    },
  );
}

/** The last failed reload, or the cycle's budget being spent. */
export function AutoReloadNotice({
  saved,
  state,
  canRetry,
  resetDate,
  onRaise,
  pending,
}: {
  saved: AutoReload;
  state: AutoReloadState;
  /** Whether saving below charges the card again, which is the retry. */
  canRetry: boolean;
  resetDate: string | null;
  /** Saves a higher budget at once; absent when saving would charge the card. */
  onRaise: ((monthlyLimitUsd: number) => void) | undefined;
  pending: boolean;
}) {
  const { t, locale } = useLocale();
  // A failure is news while reloads are expected; off, it is history.
  if (saved.enabled && saved.failure) {
    const isCardFailure = AUTO_RELOAD_CARD_FAILURE_REASONS.has(
      saved.failure.reason,
    );
    const reasonKey = CARD_FAILURE_KEYS[saved.failure.reason];
    const reasonText = reasonKey
      ? t(reasonKey)
      : t("billing.details.the_charge_failed");
    return (
      <Note tone="bad" action={isCardFailure ? <UpdateCardButton /> : null}>
        {isCardFailure ? (
          <>
            {t("billing.details.auto_reload_failed_detail", {
              date: formatDate(saved.failure.at, locale),
              reason: reasonText,
            })}{" "}
            {canRetry
              ? t("billing.details.update_your_card_then_retry")
              : t("billing.details.update_your_card_so_time_you")}
          </>
        ) : (
          t("billing.details.auto_reload_not_working", {
            email: SUPPORT_EMAIL,
          })
        )}
      </Note>
    );
  }
  if (state === "budget_spent") {
    const raised = Math.min(
      saved.monthlyLimitUsd + BUDGET_RAISE_STEP_USD,
      AUTO_RELOAD_MAX_MONTHLY_USD,
    );
    // At the maximum there is nothing to raise; the reset is the way out.
    const canRaise = raised > saved.monthlyLimitUsd;
    const until = resetDate
      ? t("billing.details.until_value", { v1: resetDate })
      : "";
    return (
      <Note
        tone="warn"
        action={
          onRaise && canRaise ? (
            <Btn size="sm" pending={pending} onClick={() => onRaise(raised)}>
              {t("billing.details.raise_budget_to_value", { v1: raised })}
            </Btn>
          ) : null
        }
      >
        {t("billing.details.auto_reload_budget_hit", {
          limit: saved.monthlyLimitUsd,
          until,
        })}
        {canRaise ? t("billing.details.raise_it_to_keep_going") : ""}
      </Note>
    );
  }
  return null;
}

/** Opens the Stripe billing portal, where the card on file is changed. */
export function UpdateCardButton() {
  const { t } = useLocale();
  const [isOpening, setIsOpening] = useState(false);

  async function openPortal() {
    setIsOpening(true);
    try {
      window.location.assign(
        await createBillingPortalSession({ data: { returnTo: BILLING_ROUTE } }),
      );
    } catch (error) {
      setIsOpening(false);
      toast.error(
        getStandardErrorMessage(
          error,
          t("billing.details.couldn_t_open_billing_portal"),
        ),
      );
    }
  }

  return (
    <Btn size="sm" pending={isOpening} onClick={() => void openPortal()}>
      {isOpening
        ? t("billing.details.opening_stripe")
        : t("billing.details.update_card")}
    </Btn>
  );
}
