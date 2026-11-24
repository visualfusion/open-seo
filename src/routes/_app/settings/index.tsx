import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ApiKeySettings } from "@/client/features/settings/ApiKeySettings";
import { SectionHeader } from "@/client/components/PageHeader";
import { Button } from "@/client/components/ui/button";
import { ThemePreferenceRadio } from "@/client/components/ThemePreferenceMenuItems";
import { LanguagePreferenceRadio } from "@/client/components/LanguagePreferenceMenuItems";
import { DistanceUnitSetting } from "@/client/features/settings/DistanceUnitSetting";
import { useLocale } from "@/client/lib/i18n";
import { everyAppAccountQueryOptions } from "@/client/features/every-app/everyAppAccountQueries";
import { ImportFromSelfHosted } from "@/client/features/every-app/ImportFromSelfHosted";
import { MoveToEveryAppSettings } from "@/client/features/every-app/MoveToEveryAppSettings";
import { DeleteAccountSettings } from "@/client/features/settings/DeleteAccountSettings";
import { McpConnectionsSettings } from "@/client/features/settings/McpConnectionsSettings";
import { PrivacySettings } from "@/client/features/settings/PrivacySettings";
import {
  isEveryAppClientAuthMode,
  isHostedClientAuthMode,
  usesBetterAuthClient,
} from "@/lib/auth-mode";
import { version } from "../../../../package.json";

export const Route = createFileRoute("/_app/settings/")({
  component: PersonalSettings,
});

function PersonalSettings() {
  const isHosted = isHostedClientAuthMode();
  const { t } = useLocale();

  // API keys need Better Auth accounts (hosted or the standalone Docker
  // edition); the analytics choices only exist on hosted.
  const hasAccounts = usesBetterAuthClient();
  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <SectionHeader title={t("settings.appearance")} />
        <div className="flex items-center justify-between gap-6">
          <span className="text-sm">{t("settings.theme")}</span>
          <ThemePreferenceRadio />
        </div>
        <div className="flex items-center justify-between gap-6">
          <div>
            <span className="text-sm">{t("settings.language")}</span>
            <p className="text-xs text-muted-foreground">
              {t("settings.language_desc")}
            </p>
          </div>
          <LanguagePreferenceRadio showLabels />
        </div>
        <DistanceUnitSetting />
      </section>

      {isEveryAppClientAuthMode() ? <EveryAppSettings /> : null}

      {isHosted ? <McpConnectionsSettings /> : null}

      {hasAccounts ? <ApiKeySettings /> : null}

      {isHosted || isEveryAppClientAuthMode() ? null : (
        <MoveToEveryAppSettings />
      )}

      {isHosted ? (
        <PrivacySettings />
      ) : (
        <section className="space-y-3">
          <SectionHeader title={t("settings.about")} />
          <div className="flex items-center justify-between gap-6">
            <span className="text-sm">{t("settings.version")}</span>
            <span className="font-mono text-sm text-muted-foreground">
              v{version}
            </span>
          </div>
        </section>
      )}

      {isHosted ? <DeleteAccountSettings /> : null}
    </div>
  );
}

// Behind an Every App gateway, which owns the account, the team and the AI
// connections: say so, link back, and take a move from a self-hosted install.
function EveryAppSettings() {
  const { t } = useLocale();
  const { data: account } = useQuery(everyAppAccountQueryOptions());
  return (
    <section className="space-y-3">
      <SectionHeader title={t("settings.every_app.title")} />
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-6">
          <p className="text-sm text-muted-foreground">
            {t("settings.every_app.description")}
          </p>
          {account?.gatewayUrl ? (
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<a href={account.gatewayUrl} />}
            >
              {t("settings.every_app.open_button")}
            </Button>
          ) : null}
        </div>
        <ImportFromSelfHosted />
      </div>
    </section>
  );
}
