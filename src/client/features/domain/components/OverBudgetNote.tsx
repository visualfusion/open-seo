import { WarningIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";

/**
 * Saved or linked filters that this scope can't send: the table shows
 * everything instead, and says why.
 */
export function OverBudgetNote({
  conditions,
  maxConditions,
}: {
  conditions: number;
  maxConditions: number;
}) {
  const { t } = useLocale();
  return (
    <p className="o-notice o-dom-budget-note" role="status">
      <WarningIcon aria-hidden />
      <span>
        {t("domain.optic.over_budget_note", {
          conditions,
          maxConditions,
        })}
      </span>
    </p>
  );
}
