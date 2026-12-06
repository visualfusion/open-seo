import { useEffect, type ReactNode } from "react";
import { ShieldWarningIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { Btn, btnClass } from "@/client/components/optic";
import { StatusCard } from "@/client/components/StatusCard";
import { Note } from "@/client/features/settings/optic/layout";
import { getClientAuthMode, usesBetterAuthClient } from "@/lib/auth-mode";
import { getSignInHref, getSignInHrefForLocation } from "@/lib/auth-redirect";

const CLOUDFLARE_SETUP_GUIDE_URL =
  "https://github.com/every-app/open-seo/blob/main/docs/SELF_HOSTING_CLOUDFLARE.md#2-configure-authentication-and-secrets";

type CardProps = {
  message: string;
  onRetry: () => void;
};

/**
 * The card for an auth failure, else `fallback`. The route error boundary and
 * the landing redirect both render errors through this, so each auth error
 * code shows the same card everywhere.
 */
export function AuthErrorCard({
  error,
  onRetry,
  fallback,
}: {
  error: unknown;
  onRetry: () => void;
  fallback: ReactNode;
}) {
  const { t } = useLocale();
  const errorCode = getErrorCode(error);
  if (errorCode !== "AUTH_CONFIG_MISSING" && errorCode !== "UNAUTHENTICATED") {
    return fallback;
  }

  const message = getStandardErrorMessage(
    error,
    t("ui.details.something_wrong"),
  );
  return (
    <div className="flex h-full min-w-0 flex-1 items-center justify-center p-4">
      {errorCode === "AUTH_CONFIG_MISSING" ? (
        <AuthConfigErrorCard message={message} onRetry={onRetry} />
      ) : (
        <UnauthenticatedErrorCard message={message} onRetry={onRetry} />
      )}
    </div>
  );
}

function AuthConfigErrorCard({ message, onRetry }: CardProps) {
  const { t } = useLocale();
  // The hint names the settings of the mode the server actually runs; the
  // alert above already carries the server's exact message.
  const clientAuthMode = getClientAuthMode();

  return (
    <StatusCard
      wide
      title={
        <>
          <ShieldWarningIcon aria-hidden />
          {t("auth.details.authentication_setup_required")}
        </>
      }
      actionsAlign="end"
      actions={
        <>
          <Btn variant="quiet" onClick={onRetry}>
            {t("auth.details.try_again")}
          </Btn>
          <a
            href={CLOUDFLARE_SETUP_GUIDE_URL}
            target="_blank"
            rel="noreferrer"
            className={btnClass("primary")}
          >
            {t("auth.details.open_setup_guide")}
          </a>
        </>
      }
    >
      <Note tone="bad">{message}</Note>

      {clientAuthMode === "hosted" ? (
        <p>
          {t("auth.details.hosted_mode_requires")}{" "}
          <code>BETTER_AUTH_SECRET</code> {t("auth.details.32_characters")}{" "}
          <code>BETTER_AUTH_URL</code>
          {t("auth.details.and_google_oauth_credentials_on_the_deployment")}
        </p>
      ) : null}
      {clientAuthMode === "everyapp" ? (
        <p>
          {t("auth.details.openseo_runs_behind_an_signs_people")}{" "}
          <code>pnpm everyapp install</code>{" "}
          {t("auth.details.so_it_gets_the_and_open")}
        </p>
      ) : null}
      {clientAuthMode === "cloudflare_access" ? (
        <p>
          {t("auth.details.cloudflare_access_mode_requires")}{" "}
          <code>TEAM_DOMAIN</code> {t("auth.details.a_full_https_url_and")}{" "}
          <code>POLICY_AUD</code>{" "}
          {t("auth.details.set_on_the_deployment_protecting_this")}
        </p>
      ) : null}
    </StatusCard>
  );
}

function UnauthenticatedErrorCard({ message, onRetry }: CardProps) {
  const { t } = useLocale();
  // A sign-in page exists wherever Better Auth accounts do.
  const hasSignIn = usesBetterAuthClient();
  const signInHref =
    typeof window === "undefined"
      ? getSignInHref("/")
      : getSignInHrefForLocation(window.location);

  useEffect(() => {
    if (typeof window === "undefined" || !hasSignIn) {
      return;
    }

    window.location.replace(signInHref);
  }, [hasSignIn, signInHref]);

  if (hasSignIn) {
    return null;
  }

  return (
    <StatusCard
      title={t("auth.details.authentication_required")}
      actionsAlign="end"
      actions={
        <Btn variant="primary" onClick={onRetry}>
          {t("auth.details.try_again")}
        </Btn>
      }
    >
      <p>{message}</p>
      <p>{t("auth.details.this_deployment_uses_external_session_then")}</p>
    </StatusCard>
  );
}
