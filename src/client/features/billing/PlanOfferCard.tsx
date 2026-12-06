import type { ReactNode } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import type { PlanOffer } from "@/client/features/billing/plan-offers";
import { Panel } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";

// Shared card for the full-page checkout screens (/subscribe). Callers
// pass the CTA and any extra notes as children.
export function PlanOfferCard({
  offer,
  description,
  priceUsd = offer.priceUsd,
  period = "month",
  features,
  highlighted = false,
  children,
}: {
  offer: PlanOffer;
  description?: string;
  priceUsd?: number;
  period?: "month" | "year";
  features: string[];
  highlighted?: boolean;
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <Panel
      as="div"
      className={cn("o-plan-card", highlighted && "o-plan-highlighted")}
    >
      <div>
        <h2 className="o-panel-title">{offer.name}</h2>
        {description ? <p className="o-plan-desc">{t(description)}</p> : null}
        {/* The credits are what sets the plans apart, so they sit with
            the price instead of at the end of the list. */}
        <p className="o-plan-price">
          <b>${priceUsd.toLocaleString()}</b>
          <span>
            {period === "year"
              ? t("billing.details.per_year")
              : t("billing.details.per_month")}
          </span>
        </p>
        <p className="o-plan-credits">
          {t("billing.details.includes_value_of_usage_credits_each_month", {
            v1: offer.monthlyCreditsUsd.toFixed(2),
          })}
        </p>
      </div>

      <ul className="o-plan-features">
        {features.map((item) => (
          <li key={item}>
            <CheckIcon aria-hidden />
            {t(item)}
          </li>
        ))}
      </ul>

      {children}
    </Panel>
  );
}
