import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AppBanner } from "@/client/layout/AppBanner";
import { billingAccountQueryOptions } from "@/client/features/billing/billingAccountQuery";
import {
  BASE_PLAN_OFFER,
  FREE_PLAN_CREDITS_USD,
} from "@/client/features/billing/plan-offers";
import { useChatGptVisit } from "@/client/features/billing/useChatGptVisit";
import { useCreditBalance } from "@/client/features/billing/useCreditBalance";
import { captureClientEvent } from "@/client/lib/posthog";
import { useCanManageBilling } from "@/client/features/team/organizationQueries";
import { useLocale } from "@/client/lib/i18n";
import { BILLING_ROUTE, SUBSCRIBE_ROUTE } from "@/shared/billing";

// The banner's height when this browser last showed the app, so the slot can
// hold its place while the billing account loads instead of pushing the page
// down when it lands.
const HEIGHT_KEY = "openseo:plan-banner-height";

/** The stored height (0 when the banner was hidden), or null if never shown. */
function readHeight() {
  try {
    const stored = localStorage.getItem(HEIGHT_KEY);
    return stored === null ? null : Number(stored) || 0;
  } catch {
    return null;
  }
}

function writeHeight(height: number) {
  try {
    if (readHeight() !== height)
      localStorage.setItem(HEIGHT_KEY, String(height));
  } catch {
    // Storage blocked: the banner just lands without a reserved place.
  }
}

// Longest the page waits for the banner on a browser that has never shown it.
const HOLD_MS = 2000;

/**
 * Whether to keep the page invisible (still loading underneath) until the
 * billing account lands, on a browser that has never shown the banner: its
 * height is unknown, so painting the page first would push it down when the
 * banner arrives. After HOLD_MS the page shows anyway.
 */
export function usePlanBannerHold(enabled: boolean) {
  const accountQuery = useQuery({ ...billingAccountQueryOptions(), enabled });
  const [unknown] = useState(() => readHeight() === null);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setExpired(true), HOLD_MS);
    return () => clearTimeout(timer);
  }, []);
  return enabled && unknown && !expired && accountQuery.isPending;
}

/** The plan and credits banner, holding its last height while it loads. */
export function FreePlanBanner() {
  const { accountQuery } = useCreditBalance();
  // Read on the page ChatGPT opened, before the account loads and the
  // visitor can move on.
  const chatGptVisit = useChatGptVisit();
  const loaded = Boolean(accountQuery.data);
  const ref = useRef<HTMLDivElement>(null);
  const [reserved, setReserved] = useState(0);

  // Before paint, so the reserved space is there in the first frame.
  useLayoutEffect(() => {
    if (!loaded) setReserved(readHeight() ?? 0);
  }, [loaded]);
  useLayoutEffect(() => {
    if (loaded) writeHeight(ref.current?.offsetHeight ?? 0);
  });

  if (!loaded) {
    // Only while it loads: a failed request shows no banner, as before.
    return reserved && accountQuery.isPending ? (
      <div className="shrink-0" style={{ height: reserved }} aria-hidden />
    ) : null;
  }
  return (
    <div ref={ref} className="shrink-0">
      <PlanBanner chatGptVisit={chatGptVisit} />
    </div>
  );
}

function PlanBanner({ chatGptVisit }: { chatGptVisit: boolean }) {
  const { t } = useLocale();
  const {
    accountQuery,
    isFreePlan,
    totalRemaining,
    isOutOfCredits,
    isLowCredits,
    refillDate,
    autoReload,
    autoReloadState,
    isPausedByBudget,
  } = useCreditBalance();
  const canManageBilling = useCanManageBilling();
  const showsOutOfCredits = Boolean(accountQuery.data) && isOutOfCredits;

  useEffect(() => {
    if (showsOutOfCredits)
      captureClientEvent("billing:out_of_credits_shown", { surface: "banner" });
  }, [showsOutOfCredits]);

  if (!accountQuery.data) {
    return null;
  }

  // Credits may be in the balance, but the budget holds them back; buying
  // more would not help, only raising it does.
  if (isPausedByBudget && autoReload) {
    const until = refillDate
      ? t("billing.details.until_value", { v1: refillDate })
      : "";
    return (
      <AppBanner variant="warning">
        {canManageBilling ? (
          <>
            {t("billing.details.you_ve_hit_your")}
            {autoReload.monthlyLimitUsd}{" "}
            {t("billing.details.monthly_auto_reload_budget_are_paused")}
            {until}.{" "}
            <Link to={BILLING_ROUTE} className="o-ws-link">
              {t("billing.details.raise_your_budget")}
            </Link>{" "}
            {t("billing.details.to_keep_going")}
          </>
        ) : (
          <>
            {t("billing.details.your_organization_hit_its_so_credits")}
            {until}
            {t("billing.details.ask_the_owner_to_raise_it")}
          </>
        )}
      </AppBanner>
    );
  }

  // Out of credits with auto-reload on and working means Autumn is charging
  // the card right now; a "buy more" notice would have them pay twice.
  if (!isFreePlan && isOutOfCredits && autoReloadState === "on" && autoReload) {
    return (
      <AppBanner variant="info">
        {t("billing.details.out_of_credits_auto_reload_adding", {
          v1: autoReload.amountUsd,
        })}
      </AppBanner>
    );
  }

  // Only the owner can change the plan or buy credits, so a link would lead
  // everyone else to a page where they can't act.
  if (!canManageBilling && (isOutOfCredits || isLowCredits)) {
    return (
      <AppBanner variant={isOutOfCredits ? "destructive" : "warning"}>
        {isOutOfCredits
          ? autoReloadState === "card_failed"
            ? t("billing.details.org_out_of_credits_card_declined")
            : t("billing.details.org_used_credits")
          : t("billing.details.org_low_credits")}{" "}
        {t("billing.details.ask_owner_to_action", {
          action:
            autoReloadState === "card_failed"
              ? t("billing.details.update_it")
              : t("billing.details.add_more"),
        })}
      </AppBanner>
    );
  }

  // Free credits never refill, so a free account's owner running low, out, or
  // sent here by ChatGPT sees what's left and what Base would give them.
  if (
    canManageBilling &&
    isFreePlan &&
    (isOutOfCredits || isLowCredits || chatGptVisit)
  ) {
    return (
      <AppBanner
        variant={
          isOutOfCredits ? "destructive" : isLowCredits ? "warning" : "info"
        }
      >
        {isOutOfCredits
          ? t("billing.details.free_credits_used_amount", {
              amount: FREE_PLAN_CREDITS_USD.toFixed(2),
            })
          : t("billing.details.free_credits_left_amount", {
              remaining: totalRemaining.toFixed(2),
              total: FREE_PLAN_CREDITS_USD.toFixed(2),
            })}{" "}
        <Link
          to={SUBSCRIBE_ROUTE}
          search={{ upgrade: true }}
          className="o-ws-link"
        >
          {t("billing.details.upgrade_to_base")}
        </Link>{" "}
        {t("billing.details.to_get_monthly_credits", {
          v1: BASE_PLAN_OFFER.monthlyCreditsUsd,
        })}
      </AppBanner>
    );
  }

  const creditsActionLink = (
    <Link to={BILLING_ROUTE} className="o-ws-link">
      {t("billing.details.buy_more_credits")}
    </Link>
  );

  if (isOutOfCredits) {
    return (
      <AppBanner variant="destructive">
        {autoReloadState === "card_failed" ? (
          <>
            {t("billing.details.auto_reload_card_failed_banner")}{" "}
            <Link to={BILLING_ROUTE} className="o-ws-link">
              {t("billing.details.update_your_card")}
            </Link>{" "}
            {t("billing.details.to_keep_going")}
          </>
        ) : autoReloadState === "failed" ? (
          <>
            {t("billing.details.auto_reload_failed_banner")} {creditsActionLink}{" "}
            {t("billing.details.to_keep_going")}
          </>
        ) : (
          <>
            {t("billing.details.month_credits_used_banner")} {creditsActionLink}{" "}
            {t("billing.details.to_keep_going_2")}
            {refillDate
              ? t("billing.details.or_wait_for_them_on_value", {
                  v1: refillDate,
                })
              : ""}
            .
          </>
        )}
      </AppBanner>
    );
  }

  if (isLowCredits) {
    return (
      <AppBanner variant="warning">
        {t("billing.details.you_re_running_low_on_credits")} {creditsActionLink}{" "}
        {t("billing.details.to_keep_using_openseo")}
      </AppBanner>
    );
  }

  if (isFreePlan) {
    return (
      <AppBanner variant="info">
        {t("billing.details.we_hope_you_re_enjoying_openseo")}{" "}
        <Link
          to={SUBSCRIBE_ROUTE}
          search={{ upgrade: true }}
          className="o-ws-link"
        >
          {t("billing.details.upgrade_anytime")}
        </Link>{" "}
        {t("billing.details.or")}{" "}
        <Link to="/support" className="o-ws-link">
          {t("billing.details.reach_out_with_questions")}
        </Link>
        .
      </AppBanner>
    );
  }

  return null;
}
