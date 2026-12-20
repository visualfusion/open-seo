import { useState, type ReactNode } from "react";
import { revalidateLogic } from "@tanstack/react-form";
import { z } from "zod";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Btn } from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { AnalyticsSetupProblem, UMAMI_CLOUD_HOST } from "@/shared/analytics";
import { connectUmami, listUmamiWebsites } from "@/serverFunctions/umami";

// Umami setup in two steps: Cloud or a self-hosted address and an API key,
// then the website that key can view.

enum Location {
  Cloud = "cloud",
  SelfHosted = "self_hosted",
}

const PROBLEM_KEYS: Record<AnalyticsSetupProblem, string> = {
  [AnalyticsSetupProblem.HostRejected]:
    "analytics.umami.problems.host_rejected",
  [AnalyticsSetupProblem.SelfHostedUnavailable]:
    "analytics.umami.problems.self_hosted_unavailable",
  [AnalyticsSetupProblem.KeyRejected]: "analytics.umami.problems.key_rejected",
  [AnalyticsSetupProblem.PlanRequired]:
    "analytics.umami.problems.plan_required",
  [AnalyticsSetupProblem.SiteNotFound]:
    "analytics.umami.problems.site_not_found",
  [AnalyticsSetupProblem.Unreachable]: "analytics.umami.problems.unreachable",
};

// Behind an Every App gateway the gateway holds the key, so none is entered.
const credentialsSchema = (keyOnGateway: boolean, t: (key: string) => string) =>
  z
    .object({
      location: z.enum(Location),
      host: z.string().trim(),
      apiKey: keyOnGateway
        ? z.string()
        : z
            .string()
            .trim()
            .regex(
              /^[\x21-\x7e]{10,500}$/,
              t("analytics.umami.api_key_invalid"),
            ),
    })
    .refine(
      (value) =>
        value.location !== Location.SelfHosted || value.host.length > 0,
      { path: ["host"], message: t("analytics.umami.host_required") },
    );

export type UmamiLookup = {
  host: string;
  apiKey: string | null;
  websites: { id: string; name: string; domain: string | null }[];
};

export function UmamiCredentialsForm({
  projectId,
  keyOnGateway,
  onFound,
  secondaryAction,
}: {
  projectId: string;
  keyOnGateway: boolean;
  onFound: (lookup: UmamiLookup) => void;
  secondaryAction?: ReactNode;
}) {
  const { t } = useLocale();
  const [formError, setFormError] = useState<string | null>(null);
  const locations = [
    { value: Location.Cloud, label: t("analytics.umami.location_cloud") },
    {
      value: Location.SelfHosted,
      label: t("analytics.umami.location_self_hosted"),
    },
  ];
  const defaultValues: { location: Location; host: string; apiKey: string } = {
    location: Location.Cloud,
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
        host:
          value.location === Location.SelfHosted
            ? value.host.trim()
            : UMAMI_CLOUD_HOST,
        apiKey: keyOnGateway ? null : value.apiKey.trim(),
      };
      const result = await listUmamiWebsites({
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
          websites: result.websites,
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
        <form.AppField name="location">
          {(field) => (
            <field.SelectField
              label={t("analytics.umami.instance_label")}
              items={locations}
            />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values.location}>
          {(location) =>
            location === Location.SelfHosted ? (
              <form.AppField name="host">
                {(field) => (
                  <field.TextField
                    label={t("analytics.umami.host_label")}
                    placeholder={t("analytics.umami.host_placeholder")}
                    inputMode="url"
                    autoComplete="off"
                  />
                )}
              </form.AppField>
            ) : null
          }
        </form.Subscribe>
        {keyOnGateway ? null : (
          <form.AppField name="apiKey">
            {(field) => (
              <field.TextField
                label={t("analytics.umami.api_key_label")}
                type="password"
                autoComplete="off"
                description={t("analytics.umami.api_key_desc")}
              />
            )}
          </form.AppField>
        )}
        {formError ? (
          <p role="alert" className="o-ws-hint o-ws-error">
            {formError}
          </p>
        ) : null}
        <div className="o-an-form-actions">
          {secondaryAction}
          <form.SubmitButton>
            {t("analytics.umami.find_websites")}
          </form.SubmitButton>
        </div>
      </form.Form>
    </form.AppForm>
  );
}

export function UmamiWebsitePicker({
  projectId,
  lookup,
  onBack,
  onConnected,
}: {
  projectId: string;
  lookup: UmamiLookup;
  onBack: () => void;
  onConnected: () => void;
}) {
  const { t } = useLocale();
  const [formError, setFormError] = useState<string | null>(null);
  const items = lookup.websites.map((website) => ({
    value: website.id,
    label: website.domain
      ? `${website.name} (${website.domain})`
      : website.name,
  }));
  const form = useAppForm({
    defaultValues: { websiteId: items[0]?.value ?? "" },
    onSubmit: async ({ value }) => {
      setFormError(null);
      const result = await connectUmami({
        data: {
          projectId,
          host: lookup.host,
          apiKey: lookup.apiKey,
          websiteId: value.websiteId,
          // Umami keeps no time zone for a website; its dashboard reads days
          // in the viewer's.
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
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
        <p className="o-ws-gcard-desc">{t("analytics.umami.empty_websites")}</p>
        <div className="o-an-form-actions">
          <Btn onClick={onBack}>{t("analytics.common.back")}</Btn>
        </div>
      </>
    );
  }
  return (
    <form.AppForm>
      <form.Form className="o-an-form">
        <form.AppField name="websiteId">
          {(field) => (
            <field.SelectField
              label={t("analytics.umami.website_label")}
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
