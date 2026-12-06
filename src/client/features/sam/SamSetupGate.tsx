import { Link } from "@tanstack/react-router";
import {
  ArrowSquareOutIcon,
  ShieldWarningIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import { Spinner } from "@/client/components/optic";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { SamGate } from "./SamScreens";
import { useLocale } from "@/client/lib/i18n";

export function SamSetupGate({
  errorMessage,
  isRefetching,
  onRetry,
}: {
  errorMessage: string | null;
  isRefetching: boolean;
  onRetry: () => void;
}) {
  const { t } = useLocale();
  return (
    <SamGate
      icon={WrenchIcon}
      tone="warn"
      title={t("sam.setup_gate.title")}
      actions={
        <>
          <button
            type="button"
            className="o-btn o-btn-primary"
            disabled={isRefetching}
            onClick={onRetry}
          >
            {isRefetching ? <Spinner size="xs" /> : null}
            {t("sam.setup_gate.confirm_key")}
          </button>
          <a
            className="o-btn o-btn-secondary"
            href="https://openrouter.ai/settings/keys"
            target="_blank"
            rel="noreferrer"
          >
            {t("sam.setup_gate.open_keys")}
            <ArrowSquareOutIcon aria-hidden />
          </a>
        </>
      }
    >
      {isEveryAppClientAuthMode() ? (
        <p>
          {t("sam.setup_gate.everyapp_p1_prefix")}
          <code>pnpm everyapp secret set OPENROUTER_API_KEY</code>
          {t("sam.setup_gate.everyapp_p1_suffix")}
        </p>
      ) : (
        <p>
          {t("sam.setup_gate.selfhosted_p1_prefix")}
          <code>OPENROUTER_API_KEY</code>
          {t("sam.setup_gate.selfhosted_p1_suffix")}
        </p>
      )}
      <p className="o-sam-gate-note">
        {t("sam.setup_gate.guide_prefix")}
        <Link to="/help/openrouter-api-key">
          {t("sam.setup_gate.guide_link")}
        </Link>
        {t("sam.setup_gate.guide_suffix")}
      </p>
      {errorMessage ? (
        <div className="o-notice" role="alert">
          <ShieldWarningIcon aria-hidden />
          <span>{errorMessage}</span>
        </div>
      ) : null}
    </SamGate>
  );
}
