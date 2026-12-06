import { WarningIcon, InfoIcon } from "@phosphor-icons/react";
import { SafeExternalLink } from "@/client/components/SafeExternalLink";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { useLocale } from "@/client/lib/i18n";

const EVERY_APP_GOOGLE_SETUP_URL =
  "https://everyapp.com/docs/providers/google#connect-accounts";

export function GoogleOAuthSetupWarning({
  integrationName,
  docsUrl,
}: {
  integrationName: string;
  docsUrl: string;
}) {
  const { t } = useLocale();
  if (isEveryAppClientAuthMode()) {
    // Google connects through the gateway, which holds the Google client;
    // OpenSEO holds none here (server/features/google/googleAccess.ts).
    return (
      <div className="o-ws-note">
        <InfoIcon aria-hidden />
        <div className="o-ws-note-text">
          <p>
            <b>{t("integrations.details.add_google_to_every_app_first")}.</b>{" "}
            {t("integrations.details.an_owner_or_admin_a_google")}{" "}
            <code>
              https://&lt;your gateway&gt;/connect/google-workspace/callback
            </code>
            {t("integrations.details.then_paste_its_client_every_app")}{" "}
            <code>
              pnpm everyapp secret set GOOGLE_WORKSPACE_CLIENT_ID
              GOOGLE_WORKSPACE_CLIENT_SECRET
            </code>
            {t("integrations.details.then_connect")} {integrationName}{" "}
            {t("integrations.details.here")}
          </p>
          <p>
            <SafeExternalLink
              url={EVERY_APP_GOOGLE_SETUP_URL}
              label={t("integrations.details.how_to_add_a_provider")}
              className="o-ws-ext"
            />
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="o-ws-note o-ws-note-warn">
      <WarningIcon aria-hidden />
      <div className="o-ws-note-text">
        <p>
          <b>{t("integrations.details.google_oauth_client_not_configured")}.</b>{" "}
          {t("integrations.details.add_your_google_client_this_openseo")}{" "}
          {integrationName}.
        </p>
        <p>
          <SafeExternalLink
            url={docsUrl}
            label={t("integrations.details.open_setup_guide")}
            className="o-ws-ext"
          />
        </p>
      </div>
    </div>
  );
}
