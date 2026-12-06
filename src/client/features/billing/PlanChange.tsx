import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { Btn, btnClass } from "@/client/components/optic";
import type { PlanOffer } from "@/client/features/billing/plan-offers";
import { SUPPORT_EMAIL } from "@/client/lib/support";
import { useLocale } from "@/client/lib/i18n";
import {
  canUpgradePlan,
  isMonthlyPlan,
  SUBSCRIBE_ROUTE,
} from "@/shared/billing";

/** Opens the plan picker from Billing. Yearly plans and plans granted by
 *  hand change by email, so they get no button. */
export function ChangePlanButton({ planId }: { planId: string | null }) {
  const { t } = useLocale();
  if (!isMonthlyPlan(planId)) return null;
  return (
    <Link
      to={SUBSCRIBE_ROUTE}
      search={{ upgrade: true }}
      className="o-btn o-btn-secondary"
    >
      {t("billing.details.change_plan")}
    </Link>
  );
}

/** A plan card's button for a paying customer: they move up in the app, and
 *  down or to a yearly plan through support (see canUpgradePlan). */
export function PlanChangeAction({
  offer,
  currentPlanId,
  highlighted,
  yearly,
  onUpgrade,
  onSwitchToYearly,
}: {
  offer: PlanOffer;
  currentPlanId: string | null;
  highlighted: boolean;
  /** The card shows the plan's yearly price. */
  yearly: boolean;
  onUpgrade: () => void;
  onSwitchToYearly: () => void;
}) {
  const { t } = useLocale();
  if (yearly) {
    return (
      <Btn
        size="lg"
        className="w-full"
        variant={highlighted ? "primary" : "secondary"}
        onClick={onSwitchToYearly}
      >
        {t("billing.details.switch_to_yearly")}
      </Btn>
    );
  }
  if (offer.planId === currentPlanId) {
    return (
      <Btn size="lg" className="w-full" disabled>
        {t("billing.details.current_plan")}
      </Btn>
    );
  }
  if (canUpgradePlan(currentPlanId, offer.planId)) {
    return (
      <Btn
        size="lg"
        className="w-full"
        variant={highlighted ? "primary" : "secondary"}
        onClick={onUpgrade}
      >
        {t("billing.details.upgrade")}
      </Btn>
    );
  }
  return (
    <a
      className={cn(btnClass("secondary", "lg"), "w-full")}
      href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
        t("billing.details.switch_to_the_value", { v1: offer.name }),
      )}`}
    >
      {t("billing.details.email_us_to_switch")}
    </a>
  );
}
