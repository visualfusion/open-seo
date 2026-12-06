import { Spinner } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";

/** "Checking…" while a step loads what it needs. */
export function OnboardingWait() {
  const { t } = useLocale();
  return (
    <p className="o-ob-wait">
      <Spinner size="xs" label={t("auth.onboarding.checking")} />
      <span aria-hidden>{t("auth.onboarding.checking")}</span>
    </p>
  );
}
