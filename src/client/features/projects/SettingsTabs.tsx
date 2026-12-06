import { Link } from "@tanstack/react-router";
import { NavSeg, navLinkActive } from "@/client/features/settings/optic/layout";
import { useLocale } from "@/client/lib/i18n";

export function SettingsTabs({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  return (
    <NavSeg label={t("project_settings.sections")}>
      <Link
        to="/p/$projectId/settings"
        params={{ projectId }}
        activeOptions={{ exact: true }}
        activeProps={navLinkActive}
      >
        {t("project_settings.tabs.general")}
      </Link>
      <Link
        to="/p/$projectId/settings/integrations"
        params={{ projectId }}
        activeProps={navLinkActive}
      >
        {t("project_settings.tabs.integrations")}
      </Link>
    </NavSeg>
  );
}
