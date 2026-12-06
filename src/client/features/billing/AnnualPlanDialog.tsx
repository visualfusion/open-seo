import { Btn, btnClass, GlassDialog } from "@/client/components/optic";
import { SUPPORT_EMAIL } from "@/client/lib/support";
import { useLocale } from "@/client/lib/i18n";

// Checkout sells the yearly plans to organizations without a plan. A monthly
// subscriber who picks one on /subscribe is sent to support, who credit what
// is left of the month they paid for. Render it only while open.
export function AnnualPlanDialog({
  onClose,
  planName,
  annualPriceUsd,
}: {
  onClose: () => void;
  planName: string;
  annualPriceUsd: number;
}) {
  const { t } = useLocale();
  return (
    <GlassDialog
      title={t("billing.details.annual_switch_title")}
      description={t("billing.details.switch_yearly_support_desc", {
        email: SUPPORT_EMAIL,
        plan: planName,
        price: annualPriceUsd.toLocaleString(),
      })}
      onClose={onClose}
      actions={
        <>
          <Btn variant="quiet" onClick={onClose}>
            {t("common.close")}
          </Btn>
          <a
            className={btnClass("primary")}
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
              t("billing.details.yearly_value", { v1: planName }),
            )}`}
          >
            {t("billing.details.email_us")}
          </a>
        </>
      }
    />
  );
}
