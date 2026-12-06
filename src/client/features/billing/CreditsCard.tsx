import { WarningCircleIcon, WarningIcon } from "@phosphor-icons/react";
import { Panel } from "@/client/components/optic";
import { BASE_PLAN_OFFER } from "@/client/features/billing/plan-offers";
import { useCreditBalance } from "@/client/features/billing/useCreditBalance";
import { useLocale } from "@/client/lib/i18n";

/** What is left to spend: the total first, then the monthly credits against
 *  the plan's allowance and the top-up credits. */
export function CreditsCard() {
  const { t } = useLocale();
  const {
    accountQuery,
    isFreePlan,
    monthlyRemaining,
    topUpRemaining,
    totalRemaining,
    isOutOfCredits,
    isLowCredits,
    refillDate,
  } = useCreditBalance();
  const monthlyCreditsUsd = accountQuery.data?.monthlyCreditsUsd ?? 0;

  return (
    <Panel className="o-ws-sum" labelledBy="billing-credits-title">
      <h2 className="o-ws-sum-label" id="billing-credits-title">
        {t("billing.details.credits")}
      </h2>
      <p className="o-ws-sum-value">
        <span className="o-tnum">${totalRemaining.toFixed(2)}</span>
        <small>{t("billing.details.remaining")}</small>
      </p>
      {isOutOfCredits ? (
        <p className="o-ws-sum-alert" data-tone="bad">
          <WarningCircleIcon aria-hidden />
          {isFreePlan
            ? t("billing.details.you_ve_used_your_plan_to")
            : t("billing.details.you_ve_used_this_more_below", {
                v1: refillDate
                  ? t("billing.details.or_wait_for_them_on_value", {
                      v1: refillDate,
                    })
                  : "",
              })}
        </p>
      ) : isLowCredits ? (
        <p className="o-ws-sum-alert" data-tone="warn">
          <WarningIcon aria-hidden />
          <span>
            {t("billing.details.you_re_running_low_on_credits")}{" "}
            {isFreePlan
              ? t("billing.details.upgrade_to_get_per_month", {
                  v1: BASE_PLAN_OFFER.monthlyCreditsUsd,
                })
              : t("billing.details.buy_more_credits_below")}
          </span>
        </p>
      ) : isFreePlan ? (
        <p className="o-ws-sum-line">
          {t("billing.details.free_credits_dont_refill")}
        </p>
      ) : null}

      {isFreePlan ? null : (
        <dl className="o-ws-balances">
          <div>
            <dt>{t("billing.details.monthly_label")}</dt>
            <dd className="o-tnum">
              ${monthlyRemaining.toFixed(2)}
              {monthlyCreditsUsd > 0 ? (
                <span>
                  {" "}
                  {t("billing.details.of_amount", {
                    v1: monthlyCreditsUsd.toFixed(2),
                  })}
                </span>
              ) : null}
            </dd>
          </div>
          {monthlyCreditsUsd > 0 ? (
            <div
              className="o-ws-meter"
              role="meter"
              aria-label={t("billing.details.monthly_credits_left")}
              aria-valuemin={0}
              aria-valuemax={100}
              // Credits carried over from an upgrade can top the allowance.
              aria-valuenow={Math.round(
                Math.min(monthlyRemaining / monthlyCreditsUsd, 1) * 100,
              )}
            >
              <i
                style={{
                  width: `${Math.min(monthlyRemaining / monthlyCreditsUsd, 1) * 100}%`,
                }}
              />
            </div>
          ) : null}
          {refillDate ? (
            <p className="o-ws-sum-note">
              {t("billing.details.refills_on", { v1: refillDate })}
            </p>
          ) : null}
          <div>
            <dt>{t("billing.details.top_ups_label")}</dt>
            <dd className="o-tnum">${topUpRemaining.toFixed(2)}</dd>
          </div>
        </dl>
      )}
    </Panel>
  );
}
