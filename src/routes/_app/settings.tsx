import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { usesBetterAuthClient } from "@/lib/auth-mode";
import { pageHead } from "@/client/lib/pageHead";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import {
  NavSeg,
  navLinkActive,
  WorkspacePage,
} from "@/client/features/settings/optic/layout";

export const Route = createFileRoute("/_app/settings")({
  head: () => pageHead(getTranslation("settings.title")),
  component: SettingsLayout,
});

// Account-level settings, tabbed like project settings. Personal = the
// signed-in user (theme, API keys, analytics); Organization = the active org
// (team). Billing keeps its own page — it's linked from paywalls all over.
function SettingsLayout() {
  const { t } = useLocale();
  // Access / no-auth self-host has no memberships — the organization tab
  // would 404.
  const hasOrganization = usesBetterAuthClient();

  return (
    <WorkspacePage
      title={t("settings.title")}
      nav={
        hasOrganization ? (
          <NavSeg label={t("settings.sections")}>
            <Link
              to="/settings"
              activeOptions={{ exact: true }}
              activeProps={navLinkActive}
            >
              {t("settings.personal")}
            </Link>
            <Link to="/settings/organization" activeProps={navLinkActive}>
              {t("settings.organization")}
            </Link>
          </NavSeg>
        ) : null
      }
    >
      <Outlet />
    </WorkspacePage>
  );
}
