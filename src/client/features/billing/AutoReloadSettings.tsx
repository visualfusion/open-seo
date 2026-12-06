import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Btn } from "@/client/components/optic";
import {
  AutoReloadNotice,
  UpdateCardButton,
} from "@/client/features/billing/AutoReloadNotice";
import { BillingRow } from "@/client/features/billing/BillingRow";
import { billingAccountQueryOptions } from "@/client/features/billing/billingAccountQuery";
import { parseUsdAmount } from "@/client/features/billing/HostedBillingContentUtils";
import { useCreditBalance } from "@/client/features/billing/useCreditBalance";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { queryClient } from "@/client/tanstack-db";
import { setAutoReload } from "@/serverFunctions/billing";
import {
  AUTO_RELOAD_DEFAULTS,
  AUTO_RELOAD_MAX_MONTHLY_USD,
  AUTO_RELOAD_THRESHOLD_USD,
  isAutoReloadBudgetSpent,
  TOP_UP_MAX_USD,
  TOP_UP_MIN_USD,
  type AutoReloadSettings as AutoReloadValues,
} from "@/shared/billing";

type AutoReload = NonNullable<
  ReturnType<typeof useCreditBalance>["autoReload"]
>;

/**
 * The auto-reload row of the billing summary. Collapsed, it says what is set
 * and offers Turn on or Edit; the amounts open only when asked for. Turning
 * on can charge the first reload right away (the server buys it before
 * enabling); the button says so. A failed reload or a spent budget shows a
 * notice even while collapsed, the latter with a one-click raise.
 * Owner-only at the call site, as the server enforces.
 */
export function AutoReloadSettings() {
  const { t } = useLocale();
  const {
    topUpRemaining,
    refillDate,
    autoReload: saved,
    autoReloadState,
    autoReloadPrimesOnEnable: chargesNow,
  } = useCreditBalance();
  // The saved control while it is on; null when off or never set up.
  const on = saved?.enabled ? saved : null;

  const savedFields = () => ({
    amountUsd: String(saved?.amountUsd ?? AUTO_RELOAD_DEFAULTS.amountUsd),
    monthlyLimitUsd: String(
      saved?.monthlyLimitUsd ?? AUTO_RELOAD_DEFAULTS.monthlyLimitUsd,
    ),
  });
  const [editing, setEditing] = useState(false);
  const [fields, setFields] =
    useState<Record<keyof AutoReloadValues, string>>(savedFields);

  const amount = parseUsdAmount(fields.amountUsd, {
    fallback: saved?.amountUsd ?? AUTO_RELOAD_DEFAULTS.amountUsd,
  });
  const budget = parseUsdAmount(fields.monthlyLimitUsd, {
    min: amount.parsed,
    max: AUTO_RELOAD_MAX_MONTHLY_USD,
    fallback: saved?.monthlyLimitUsd ?? AUTO_RELOAD_DEFAULTS.monthlyLimitUsd,
  });
  const values: AutoReloadValues = {
    amountUsd: amount.parsed,
    monthlyLimitUsd: budget.parsed,
  };
  const isValid = amount.isValid && budget.isValid;
  const isDirty =
    !on ||
    on.amountUsd !== values.amountUsd ||
    on.monthlyLimitUsd !== values.monthlyLimitUsd;
  // The server decides whether saving buys the first reload now (also the
  // retry after a failed one), and the page shows that same decision.
  const budgetUnderSpend = isBudgetUnderSpend(saved, values.monthlyLimitUsd);
  const canSubmit = isValid && !budgetUnderSpend;
  const hint = hintCopy({
    saved,
    on,
    values,
    isValid,
    chargesNow,
    topUpRemaining,
    t,
  });

  const mutation = useMutation({
    mutationFn: (
      input: { enabled: false } | ({ enabled: true } & AutoReloadValues),
    ) => setAutoReload({ data: input }),
    // Errors show inline, with the portal when the card is the problem.
    meta: { errorToast: false },
    onSuccess: (_, input) => {
      void queryClient.invalidateQueries({
        queryKey: billingAccountQueryOptions().queryKey,
      });
      setEditing(false);
      toast.success(
        input.enabled
          ? t("billing.details.auto_reload_on")
          : t("billing.details.auto_reload_off"),
      );
    },
  });
  const saving = mutation.isPending && Boolean(mutation.variables?.enabled);
  const turningOff = mutation.isPending && !saving;

  const save = (next: AutoReloadValues) => {
    setFields({
      amountUsd: String(next.amountUsd),
      monthlyLimitUsd: String(next.monthlyLimitUsd),
    });
    mutation.mutate({ enabled: true, ...next });
  };

  const openForm = () => {
    setFields(savedFields());
    mutation.reset();
    setEditing(true);
  };

  const saveLabel = chargesNow
    ? t("billing.details.value_and_buy_value_now", {
        v1: on ? t("billing.details.retry") : t("billing.details.turn_on"),
        v2: values.amountUsd,
      })
    : on
      ? t("common.save")
      : t("billing.details.auto_reload_enable");

  const notice = saved ? (
    <AutoReloadNotice
      saved={saved}
      state={autoReloadState}
      canRetry={chargesNow}
      resetDate={refillDate}
      // The raise is the plain save; when saving would charge the card,
      // the form's button says so and is the way to do it.
      onRaise={
        on && !chargesNow
          ? (monthlyLimitUsd) =>
              save({ amountUsd: on.amountUsd, monthlyLimitUsd })
          : undefined
      }
      pending={mutation.isPending}
    />
  ) : null;

  return (
    <BillingRow
      label={t("billing.details.auto_reload")}
      summary={
        on ? (
          <>
            <span className="font-medium text-foreground">
              {t("billing.details.on_label")}
            </span>{" "}
            &middot;{" "}
            {t("billing.details.auto_reload_on_summary", {
              amount: on.amountUsd,
              threshold: AUTO_RELOAD_THRESHOLD_USD,
              spent: on.spentUsd.toFixed(2),
              limit: on.monthlyLimitUsd,
              resets: refillDate
                ? t("billing.details.resets_value", { v1: refillDate })
                : "",
            })}
          </>
        ) : (
          t("billing.details.auto_reload_off_summary", {
            threshold: AUTO_RELOAD_THRESHOLD_USD,
          })
        )
      }
      action={
        editing ? null : (
          <Btn size="sm" onClick={openForm}>
            {!on
              ? t("billing.details.turn_on")
              : chargesNow
                ? t("billing.details.retry")
                : t("billing.details.edit")}
          </Btn>
        )
      }
    >
      {notice}
      {editing ? (
        <div className="o-ws-reload-form">
          <div className="o-ws-two">
            <AmountField
              id="auto-reload-amount"
              label={t("billing.details.add_each_time")}
              value={fields.amountUsd}
              error={
                amount.isValid
                  ? undefined
                  : t("billing.details.enter_between_value_value", {
                      v1: TOP_UP_MIN_USD,
                      v2: TOP_UP_MAX_USD,
                    })
              }
              onChange={(value) =>
                setFields((prev) => ({ ...prev, amountUsd: value }))
              }
            />
            <AmountField
              id="auto-reload-budget"
              label={t("billing.details.monthly_budget")}
              value={fields.monthlyLimitUsd}
              error={
                budget.isValid
                  ? undefined
                  : t("billing.details.enter_between_value_value", {
                      v1: amount.parsed,
                      v2: AUTO_RELOAD_MAX_MONTHLY_USD,
                    })
              }
              onChange={(value) =>
                setFields((prev) => ({ ...prev, monthlyLimitUsd: value }))
              }
            />
          </div>
          <p className="o-ws-faint">
            {t("billing.details.the_budget_caps_what_up_credits")}
          </p>

          {hint ? <p className="o-ws-warn-line">{hint}</p> : null}

          <div className="o-ws-reload-actions">
            <Btn
              variant="primary"
              size="sm"
              pending={saving}
              disabled={mutation.isPending || !canSubmit}
              onClick={() =>
                // Nothing to change and nothing to retry: just close.
                isDirty || chargesNow ? save(values) : setEditing(false)
              }
            >
              {saveLabel}
            </Btn>
            <Btn
              variant="quiet"
              size="sm"
              disabled={mutation.isPending}
              onClick={() => setEditing(false)}
            >
              {t("common.cancel")}
            </Btn>
            {on ? (
              <Btn
                variant="quiet"
                size="sm"
                className="o-ws-push"
                pending={turningOff}
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ enabled: false })}
              >
                {t("billing.details.turn_off_auto_reload")}
              </Btn>
            ) : null}
          </div>

          {mutation.isError ? (
            <div className="o-ws-note o-ws-note-bad" role="alert">
              <div className="o-ws-note-text">
                {getStandardErrorMessage(
                  mutation.error,
                  t("billing.details.couldn_t_save_auto_reload"),
                )}
              </div>
              {getErrorCode(mutation.error) === "PAYMENT_METHOD_REQUIRED" ? (
                <div className="o-ws-note-action">
                  <UpdateCardButton />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </BillingRow>
  );
}

// Autumn keeps the cycle's top-up spend while auto-reload is off, so a
// budget the spend already reaches pauses the credits at once, and a turn-on
// that buys now would buy credits that cannot be used. The server refuses
// it; the page says so first.
function isBudgetUnderSpend(saved: AutoReload | null, monthlyLimitUsd: number) {
  return (
    saved !== null &&
    saved.spentUsd > 0 &&
    isAutoReloadBudgetSpent(saved.spentUsd, monthlyLimitUsd)
  );
}

/** The amber line under the fields: a budget the spend has reached (unless
 *  the notice above already says it), else what saving charges now. */
function hintCopy({
  saved,
  on,
  values,
  isValid,
  chargesNow,
  topUpRemaining,
  t,
}: {
  saved: AutoReload | null;
  on: AutoReload | null;
  values: AutoReloadValues;
  isValid: boolean;
  chargesNow: boolean;
  topUpRemaining: number;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  if (
    saved &&
    isBudgetUnderSpend(saved, values.monthlyLimitUsd) &&
    (!on || values.monthlyLimitUsd !== on.monthlyLimitUsd)
  ) {
    return t("billing.details.you_ve_already_spent_credits_this", {
      v1: saved.spentUsd.toFixed(2),
      v2: Math.ceil(saved.spentUsd + AUTO_RELOAD_THRESHOLD_USD),
    });
  }
  if (!chargesNow || !isValid) return null;
  if (on) {
    return t("billing.details.retrying_charges_your_card_value_now", {
      v1: values.amountUsd,
    });
  }
  if (topUpRemaining > 0) {
    return t("billing.details.your_top_up_credits_so_turning", {
      v1: topUpRemaining.toFixed(2),
      v2: values.amountUsd,
    });
  }
  return t("billing.details.you_have_no_top_turning_this", {
    v1: values.amountUsd,
  });
}

function AmountField({
  id,
  label,
  value,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div className="o-ws-stack">
      <label htmlFor={id} className="o-ws-faint">
        {label}
      </label>
      <span
        className="o-ws-money"
        data-invalid={error !== undefined ? "" : undefined}
      >
        <span aria-hidden>$</span>
        <input
          id={id}
          type="number"
          step={1}
          inputMode="numeric"
          aria-invalid={error !== undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </span>
      {error ? (
        <p id={`${id}-error`} className="o-ws-hint o-ws-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
