import { useId, useState } from "react";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderDashedIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { z } from "zod";
import { revalidateLogic } from "@tanstack/react-form";
import { Btn, ConfirmAction, SectionMessage } from "@/client/components/optic";
import { useAppForm } from "@/client/components/form/useAppForm";
import {
  aiTrackerQueryOptions,
  aiVisibilityKey,
} from "@/client/features/ai-visibility/shared";
import { ProjectMarketFields } from "@/client/features/projects/ProjectMarketFields";
import {
  GhostRows,
  LoadError,
  Row,
  Section,
} from "@/client/features/settings/optic/layout";
import {
  clearLastProjectId,
  getLastProjectId,
} from "@/client/lib/active-project";
import { getFieldError } from "@/client/lib/forms";
import { toastInitialAudit } from "@/client/features/projects/initialAuditToast";
import { useLocale } from "@/client/lib/i18n";
import { archiveProject, updateProject } from "@/serverFunctions/projects";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { isDefaultProjectName } from "@/shared/ai-visibility";
import type { ProjectSummary } from "./types";

export function ProjectGeneralSettings({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const projectsQuery = useQuery(projectsQueryOptions());
  const projects = projectsQuery.data;

  if (projectsQuery.isPending) {
    return (
      <Section title={t("project_settings.general.title")}>
        <GhostRows rows={3} label={t("project_settings.general.loading")} />
      </Section>
    );
  }
  if (!projects) {
    return (
      <Section title={t("project_settings.general.title")}>
        <LoadError
          error={projectsQuery.error}
          fallback={t("project_settings.general.error_loading")}
          onRetry={() => void projectsQuery.refetch()}
          retrying={projectsQuery.isFetching}
        />
      </Section>
    );
  }
  const project = projects.find((entry) => entry.id === projectId);
  if (!project) {
    return (
      <Section title={t("project_settings.general.title")}>
        <SectionMessage
          icon={FolderDashedIcon}
          title={t("project_settings.general.not_found_title")}
        >
          {t("project_settings.general.not_found_desc")}
        </SectionMessage>
      </Section>
    );
  }
  return (
    <>
      {projectsQuery.isError ? (
        <LoadError
          error={projectsQuery.error}
          fallback={t("project_settings.general.error_refreshing")}
          onRetry={() => void projectsQuery.refetch()}
          retrying={projectsQuery.isFetching}
        />
      ) : null}
      {/* key resets the form's local state when switching between projects */}
      <GeneralSection key={project.id} project={project} />
      <ArchiveSection project={project} canArchive={projects.length > 1} />
    </>
  );
}

function GeneralSection({ project }: { project: ProjectSummary }) {
  const { t } = useLocale();
  const generalSchema = z.object({
    name: z.string().trim().min(1, t("project_settings.general.name_required")),
    domain: z.string(),
    market: z.object({ locationCode: z.number(), languageCode: z.string() }),
  });
  const queryClient = useQueryClient();
  const nameId = useId();
  const domainId = useId();
  const [keepBrand, setKeepBrand] = useState(false);

  const updateMutation = useMutation({
    mutationFn: (values: z.infer<typeof generalSchema>) =>
      updateProject({
        data: {
          projectId: project.id,
          name: values.name.trim(),
          // Keep tracking saves the old name as the brand, with the rename.
          brandName:
            keepBrand && values.name.trim() !== project.name
              ? project.name
              : undefined,
          domain: values.domain.trim() || undefined,
          ...values.market,
        },
      }),
    onSuccess: async (saved) => {
      if (
        saved.locationCode !== project.locationCode ||
        saved.languageCode !== project.languageCode
      ) {
        // An omitted market in a search URL now means something different.
        // Drop the in-memory results without automatically rerunning paid
        // searches. The server checks the resolved market on disk restores.
        for (const feature of [
          "keywordResearch",
          "serpAnalysis",
          "domain-overview",
          "domain-keywords",
          "domain-pages",
        ]) {
          queryClient.removeQueries({ queryKey: [feature, project.id] });
          queryClient.removeQueries({
            queryKey: ["search-preview", feature, project.id],
          });
        }
      }
      await queryClient.invalidateQueries({
        queryKey: projectsQueryOptions().queryKey,
      });
      await queryClient.invalidateQueries({
        queryKey: ["dashboardActivation", project.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["dashboardOverview", project.id],
      });
      await queryClient.invalidateQueries({
        queryKey: aiVisibilityKey(project.id),
      });
      setKeepBrand(false);
      toast.success(t("project_settings.general.updated"));
      toastInitialAudit(saved.initialAudit);
    },
  });

  const form = useAppForm({
    defaultValues: {
      name: project.name,
      domain: project.domain ?? "",
      market: {
        locationCode: project.locationCode,
        languageCode: project.languageCode,
      },
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: generalSchema },
    onSubmit: async ({ value, formApi }) => {
      await updateMutation.mutateAsync(value);
      // The saved values are the new baseline, so Save disables again. An edit
      // made while the save ran replaces the values object, and then the form
      // keeps that edit and Save stays on.
      if (formApi.state.values === value) formApi.reset(value);
    },
  });

  return (
    <form.AppForm>
      <form.Form>
        <Section
          title={t("project_settings.general.title")}
          footer={
            <>
              <form.Subscribe selector={(state) => state.values.name}>
                {(name) => (
                  <BrandChangeNote
                    project={project}
                    name={name}
                    keeping={keepBrand}
                    onKeep={() => setKeepBrand(true)}
                  />
                )}
              </form.Subscribe>
              <form.Subscribe
                selector={(state) => [state.isDefaultValue, state.isSubmitting]}
              >
                {([isDefaultValue, isSubmitting]) => (
                  <Btn
                    type="submit"
                    variant="primary"
                    disabled={isDefaultValue}
                    pending={isSubmitting}
                  >
                    {t("project_settings.general.save_changes")}
                  </Btn>
                )}
              </form.Subscribe>
            </>
          }
        >
          <form.Field name="name">
            {(field) => {
              const error = getFieldError(field.state.meta.errors);
              return (
                <Row
                  field
                  label={t("project_settings.general.name")}
                  htmlFor={nameId}
                  error={error}
                  hintId={`${nameId}-hint`}
                >
                  <input
                    id={nameId}
                    className="o-input"
                    name={field.name}
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                    maxLength={120}
                    required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${nameId}-hint` : undefined}
                  />
                </Row>
              );
            }}
          </form.Field>

          <form.Field name="domain">
            {(field) => (
              <Row
                field
                label={
                  <>
                    {t("project_settings.general.website")}
                    <span className="o-ws-opt">
                      {t("project_settings.general.optional_badge")}
                    </span>
                  </>
                }
                htmlFor={domainId}
                description={
                  isEveryAppClientAuthMode()
                    ? t("project_settings.general.scan_notice_everyapp")
                    : t("project_settings.general.scan_notice")
                }
              >
                <input
                  id={domainId}
                  className="o-input"
                  name={field.name}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  placeholder={t("projects.create.domain_placeholder")}
                  maxLength={255}
                />
              </Row>
            )}
          </form.Field>

          <form.Field name="market">
            {(field) => (
              <Row
                field
                labeled
                label={t("project_settings.general.market")}
                description={t("project_settings.general.market_help")}
              >
                <ProjectMarketFields
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              </Row>
            )}
          </form.Field>
        </Section>
      </form.Form>
    </form.AppForm>
  );
}

/**
 * With no brand name saved, Prompt Tracking follows the project name. This says
 * so before a rename saves, for projects it would affect.
 */
function BrandChangeNote({
  project,
  name,
  keeping,
  onKeep,
}: {
  project: ProjectSummary;
  name: string;
  keeping: boolean;
  onKeep: () => void;
}) {
  const { t } = useLocale();
  const renamed = name.trim();
  const changing =
    !project.brandName &&
    !!renamed &&
    renamed !== project.name &&
    !isDefaultProjectName(project.name) &&
    !isDefaultProjectName(renamed);
  const tracker = useQuery({
    ...aiTrackerQueryOptions(project.id),
    enabled: changing,
  });
  if (!changing || !tracker.data?.configured) return null;
  if (keeping)
    return (
      <p className="o-ws-foot-note">
        {t("project_settings.general.brand_keeping_ai", { name: project.name })}
      </p>
    );
  return (
    <p className="o-ws-foot-note">
      {t("project_settings.general.brand_changing", { renamed })}{" "}
      <button
        type="button"
        className="o-ws-link o-ws-text-btn"
        onClick={onKeep}
      >
        {t("project_settings.general.brand_keep_action", {
          name: project.name,
        })}
      </button>
    </p>
  );
}

function ArchiveSection({
  project,
  canArchive,
}: {
  project: ProjectSummary;
  canArchive: boolean;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const archiveMutation = useMutation({
    mutationFn: () => archiveProject({ data: { projectId: project.id } }),
    onSuccess: async () => {
      if (getLastProjectId() === project.id) clearLastProjectId();
      await queryClient.invalidateQueries({
        queryKey: projectsQueryOptions().queryKey,
      });
      toast.success(t("project_settings.danger.archived"));
      setConfirming(false);
      // Re-resolve to a remaining project via the landing redirect.
      void navigate({ to: "/" });
    },
  });

  return (
    <Section title={t("project_settings.danger.archive_section")}>
      <Row
        label={t("project_settings.danger.archive_row_label")}
        description={
          canArchive
            ? t("project_settings.danger.archive_row_desc")
            : t("project_settings.danger.only_project")
        }
      >
        <Btn
          variant="danger"
          size="sm"
          disabled={!canArchive}
          aria-label={t("project_settings.danger.archive_aria", {
            name: project.name,
          })}
          onClick={() => setConfirming(true)}
        >
          {t("project_settings.danger.archive_button")}
        </Btn>
      </Row>
      {confirming ? (
        <ConfirmAction
          title={t("project_settings.danger.archive_confirm_title", {
            name: project.name,
          })}
          confirmLabel={t("project_settings.danger.archive_button")}
          pending={archiveMutation.isPending}
          onClose={() => setConfirming(false)}
          onConfirm={() => archiveMutation.mutate()}
        >
          {t("project_settings.danger.archive_confirm_desc")}
        </ConfirmAction>
      ) : null}
    </Section>
  );
}
