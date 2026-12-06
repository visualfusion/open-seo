import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ProjectPage } from "@/client/features/projects/ProjectPage";
import { SettingsTabs } from "@/client/features/projects/SettingsTabs";
import { pageHead } from "@/client/lib/pageHead";
import { getTranslation, useLocale } from "@/client/lib/i18n";

export const Route = createFileRoute("/_app/p/$projectId/settings")({
  head: () => pageHead(getTranslation("project_settings.title")),
  component: ProjectSettingsLayout,
});

function ProjectSettingsLayout() {
  const { t } = useLocale();
  const { projectId } = Route.useParams();

  return (
    <ProjectPage
      projectId={projectId}
      title={t("nav.settings")}
      nav={<SettingsTabs projectId={projectId} />}
    >
      <Outlet />
    </ProjectPage>
  );
}
