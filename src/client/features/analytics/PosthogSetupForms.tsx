import { useState, type ReactNode } from "react";
import { revalidateLogic } from "@tanstack/react-form";
import { z } from "zod";
import { SafeExternalLink } from "@/client/components/SafeExternalLink";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Btn } from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { PosthogCloudHost, AnalyticsSetupProblem } from "@/shared/analytics";
import { connectPosthog, listPosthogProjects } from "@/serverFunctions/posthog";

// PostHog setup in two steps: the region or address and a personal API key,
// then the project that key can read.

const SELF_HOSTED = "self_hosted";
type Region = PosthogCloudHost | typeof SELF_HOSTED;

const PROBLEM_KEYS: Record<AnalyticsSetupProblem, string> = {
  [AnalyticsSetupProblem.HostRejected]:
    "analytics.posthog.problems.host_rejected",
  [AnalyticsSetupProblem.SelfHostedUnavailable]:
    "analytics.posthog.problems.self_hosted_unavailable",
  [AnalyticsSetupProblem.KeyRejected]:
    "analytics.posthog.problems.key_rejected",
  [AnalyticsSetupProblem.PlanRequired]:
    "analytics.posthog.problems.plan_required",
  [AnalyticsSetupProblem.SiteNotFound]:
    "analytics.posthog.problems.site_not_found",
  [AnalyticsSetupProblem.Unreachable]: "analytics.posthog.problems.unreachable",
};

const API_KEY_PATTERN = /^phx_[A-Za-z0-9]{10,200}$/;

// Behind an Every App gateway the gateway holds the key, so none is entered.
const credentialsSchema = (keyOnGateway: boolean, t: (key: string) => string) =>
  z
    .object({
      region: z.enum([PosthogCloudHost.Us, PosthogCloudHost.Eu, SELF_HOSTED]),
      host: z.string().trim(),
      apiKey: keyOnGateway
        ? z.string()
        : z
            .string()
            .trim()
            .regex(API_KEY_PATTERN, t("analytics.posthog.api_key_invalid")),
    })
    .refine((value) => value.region !== SELF_HOSTED || value.host.length > 0, {
      path: ["host"],
      message: t("analytics.posthog.host_required"),
    });

type Credentials = { host: string; apiKey: string | null };
export type Lookup = Credentials & {
  projects: { id: number; name: string }[];
};

/**
 * Connects one project to a PostHog project with a personal API key: enter
 * the region or address and key, pick a project, change it, or disconnect.
 */
export function CredentialsForm({
  projectId,
  keyOnGateway,
  onFound,
  secondaryAction,
}: {
  projectId: string;
  keyOnGateway: boolean;
  onFound: (lookup: Lookup) => void;
  secondaryAction?: ReactNode;
}) {
  const { t } = useLocale();
  const [formError, setFormError] = useState<string | null>(null);
  const regions: { value: Region; label: string }[] = [
    { value: PosthogCloudHost.Us, label: t("analytics.posthog.region_us") },
    { value: PosthogCloudHost.Eu, label: t("analytics.posthog.region_eu") },
    { value: SELF_HOSTED, label: t("analytics.posthog.region_self_hosted") },
  ];
  const defaultValues: { region: Region; host: string; apiKey: string } = {
    region: PosthogCloudHost.Us,
    host: "",
    apiKey: "",
  };
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: credentialsSchema(keyOnGateway, t) },
    onSubmit: async ({ value }) => {
      setFormError(null);
      const credentials = {
        host: value.region === SELF_HOSTED ? value.host.trim() : value.region,
        apiKey: keyOnGateway ? null : value.apiKey.trim(),
      };
      const result = await listPosthogProjects({
        data: { projectId, ...credentials },
      }).catch((error: unknown) => {
        setFormError(getStandardErrorMessage(error));
        return null;
      });
      if (!result) return;
      if (result.ok) {
        onFound({
          host: result.host,
          apiKey: credentials.apiKey,
          projects: result.projects,
        });
        return;
      }
      const message = t(PROBLEM_KEYS[result.problem]);
      if (result.problem === AnalyticsSetupProblem.HostRejected)
        form.setErrorMap({ onSubmit: { fields: { host: message } } });
      else if (result.problem === AnalyticsSetupProblem.KeyRejected)
        form.setErrorMap({ onSubmit: { fields: { apiKey: message } } });
      else setFormError(message);
    },
  });

  return (
    <form.AppForm>
      <form.Form className="o-an-form">
        <form.AppField name="region">
          {(field) => (
            <field.SelectField
              label={t("analytics.posthog.region_label")}
              items={
                keyOnGateway
                  ? regions.filter((region) => region.value !== SELF_HOSTED)
                  : regions
              }
            />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values.region}>
          {(region) => (
            <>
              {region === SELF_HOSTED ? (
                <form.AppField name="host">
                  {(field) => (
                    <field.TextField
                      label={t("analytics.posthog.host_label")}
                      placeholder={t("analytics.posthog.host_placeholder")}
                      inputMode="url"
                      autoComplete="off"
                    />
                  )}
                </form.AppField>
              ) : null}
              {keyOnGateway ? null : (
                <form.AppField name="apiKey">
                  {(field) => (
                    <field.TextField
                      label={t("analytics.posthog.api_key_label")}
                      type="password"
                      autoComplete="off"
                      placeholder={t("analytics.posthog.api_key_placeholder")}
                      description={
                        <>
                          {t("analytics.posthog.api_key_desc")}{" "}
                          {region === SELF_HOSTED ? null : (
                            <SafeExternalLink
                              url={`${region}/settings/user-api-keys`}
                              label={t("analytics.posthog.api_key_link")}
                              className="o-ws-ext"
                            />
                          )}
                        </>
                      }
                    />
                  )}
                </form.AppField>
              )}
            </>
          )}
        </form.Subscribe>
        {formError ? (
          <p role="alert" className="o-ws-hint o-ws-error">
            {formError}
          </p>
        ) : null}
        <div className="o-an-form-actions">
          {secondaryAction}
          <form.SubmitButton>
            {t("analytics.posthog.find_projects")}
          </form.SubmitButton>
        </div>
      </form.Form>
    </form.AppForm>
  );
}

export function ProjectPicker({
  projectId,
  lookup,
  onBack,
  onConnected,
}: {
  projectId: string;
  lookup: Lookup;
  onBack: () => void;
  onConnected: () => void;
}) {
  const { t } = useLocale();
  const [formError, setFormError] = useState<string | null>(null);
  const items = lookup.projects.map((project) => ({
    value: String(project.id),
    label: project.name,
  }));
  const form = useAppForm({
    defaultValues: { posthogProjectId: items[0]?.value ?? "" },
    onSubmit: async ({ value }) => {
      setFormError(null);
      const result = await connectPosthog({
        data: {
          projectId,
          host: lookup.host,
          apiKey: lookup.apiKey,
          posthogProjectId: value.posthogProjectId,
        },
      }).catch((error: unknown) => {
        setFormError(getStandardErrorMessage(error));
        return null;
      });
      if (!result) return;
      if (result.ok) onConnected();
      else setFormError(t(PROBLEM_KEYS[result.problem]));
    },
  });

  if (items.length === 0) {
    return (
      <>
        <p className="o-ws-gcard-desc">
          {t("analytics.posthog.empty_projects")}
        </p>
        <div className="o-an-form-actions">
          <Btn onClick={onBack}>{t("analytics.common.back")}</Btn>
        </div>
      </>
    );
  }
  return (
    <form.AppForm>
      <form.Form className="o-an-form">
        <form.AppField name="posthogProjectId">
          {(field) => (
            <field.SelectField
              label={t("analytics.posthog.project_label")}
              items={items}
            />
          )}
        </form.AppField>
        {formError ? (
          <p role="alert" className="o-ws-hint o-ws-error">
            {formError}
          </p>
        ) : null}
        <div className="o-an-form-actions">
          <Btn variant="quiet" onClick={onBack}>
            {t("analytics.common.back")}
          </Btn>
          <form.SubmitButton>{t("analytics.common.connect")}</form.SubmitButton>
        </div>
      </form.Form>
    </form.AppForm>
  );
}
