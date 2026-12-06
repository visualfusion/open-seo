import { Link } from "@tanstack/react-router";
import { SparkleIcon } from "@phosphor-icons/react";
import { SamGate } from "./SamScreens";
import { useLocale } from "@/client/lib/i18n";

/**
 * Shown on the chat route until the user opts into Sam. Sam is the OpenSEO
 * MCP plus skills wrapped in an in-app chat; the agents people already use
 * run that same toolset with a more mature harness, so the primary action
 * points there and Sam is the explicit fallback.
 */
export function SamBetaGate({ onContinue }: { onContinue: () => void }) {
  const { t } = useLocale();
  return (
    <SamGate
      icon={SparkleIcon}
      title={t("sam.beta_gate.title")}
      actions={
        <>
          <Link className="o-btn o-btn-primary" to="/ai">
            {t("sam.beta_gate.setup_agent")}
          </Link>
          <button
            type="button"
            className="o-btn o-btn-quiet"
            onClick={onContinue}
          >
            {t("sam.beta_gate.use_anyway")}
          </button>
        </>
      }
    >
      <p>{t("sam.beta_gate.p1")}</p>
      <p>{t("sam.beta_gate.p2")}</p>
    </SamGate>
  );
}
