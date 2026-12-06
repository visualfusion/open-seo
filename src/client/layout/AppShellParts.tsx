import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  WarningIcon,
  ArrowSquareOutIcon,
  InfoIcon,
} from "@phosphor-icons/react";
import { AppBanner } from "@/client/layout/AppBanner";
import { dataforseoHelpLinkOptions } from "@/client/navigation/items";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { Btn, btnClass, GlassDialog } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";

function SeoApiStatusBanners({
  shouldShowSeoApiWarning,
  seoApiKeyStatusError,
}: {
  shouldShowSeoApiWarning: boolean;
  seoApiKeyStatusError: boolean;
}) {
  const { t } = useLocale();
  const icon = <WarningIcon className="size-4 shrink-0" />;
  const helpLink = (
    <Link {...dataforseoHelpLinkOptions} className="o-ws-link">
      {t("shell.help_page")}
    </Link>
  );
  return (
    <>
      {shouldShowSeoApiWarning ? (
        <AppBanner variant="warning" icon={icon}>
          {isEveryAppClientAuthMode() ? (
            <>
              {t("shell.dataforseo_warning_everyapp_prefix")}{" "}
              <code>pnpm everyapp secret set DATAFORSEO_API_KEY</code>
              {t("shell.dataforseo_warning_everyapp_or")}{" "}
              <code>TREG_API_TOKEN</code>{" "}
              {t("shell.dataforseo_warning_everyapp_treg")} {helpLink}.
            </>
          ) : (
            <>
              {t("shell.dataforseo_warning")} {helpLink}.
            </>
          )}
        </AppBanner>
      ) : null}

      {seoApiKeyStatusError ? (
        <AppBanner variant="info" icon={icon}>
          {t("shell.dataforseo_error")} {helpLink}.
        </AppBanner>
      ) : null}
    </>
  );
}

const DOCKER_MOVE_URL =
  "https://github.com/every-app/open-seo/blob/main/docs/SELF_HOSTING_DOCKER.md#move-from-the-old-docker-image";
const DOCKER_MOVE_DISMISSED_KEY = "openseo:docker-move-dismissed";

// The old single-container Docker image builds the app at startup with this
// flag set (deploy/docker/Dockerfile), so only its users see the notice.
function LegacyDockerBanner() {
  const { t } = useLocale();
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DOCKER_MOVE_DISMISSED_KEY) === "1",
  );
  if (import.meta.env.VITE_OPENSEO_LEGACY_DOCKER !== "true" || dismissed) {
    return null;
  }
  return (
    <AppBanner variant="info" icon={<InfoIcon className="size-4 shrink-0" />}>
      {t("shell.legacy_docker_notice")}{" "}
      <a
        href={DOCKER_MOVE_URL}
        target="_blank"
        rel="noreferrer"
        className="o-ws-link"
      >
        {t("shell.legacy_docker_how_to_move")}
      </a>{" "}
      ·{" "}
      <button
        type="button"
        className="o-ws-link"
        onClick={() => {
          localStorage.setItem(DOCKER_MOVE_DISMISSED_KEY, "1");
          setDismissed(true);
        }}
      >
        {t("shell.dismiss")}
      </button>
    </AppBanner>
  );
}

function MissingSeoSetupModal({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  const everyApp = isEveryAppClientAuthMode();
  return (
    <GlassDialog
      closeButton
      className="[--o-dialog-title-h:32px]"
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-warning/20 text-warning">
            <WarningIcon className="size-4" aria-hidden />
          </span>
          {everyApp
            ? t("shell.missing_setup_title_everyapp")
            : t("shell.missing_setup_title")}
        </span>
      }
      description={
        everyApp ? (
          <>
            {t("shell.missing_setup_desc_everyapp_prefix")}{" "}
            <code>pnpm everyapp secret set DATAFORSEO_API_KEY</code>
            {t("shell.dataforseo_warning_everyapp_or")}{" "}
            <code>TREG_API_TOKEN</code>{" "}
            {t("shell.missing_setup_desc_everyapp_treg")}
          </>
        ) : (
          t("shell.missing_setup_desc")
        )
      }
      actions={
        <>
          <Btn variant="quiet" onClick={onClose}>
            {t("shell.dismiss")}
          </Btn>
          <Link
            {...dataforseoHelpLinkOptions}
            onClick={onClose}
            className={btnClass("primary")}
          >
            {t("shell.open_setup_guide")}
            <ArrowSquareOutIcon aria-hidden />
          </Link>
        </>
      }
    />
  );
}

export { LegacyDockerBanner, MissingSeoSetupModal, SeoApiStatusBanners };
