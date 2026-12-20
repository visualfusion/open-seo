import { useState } from "react";
import { revalidateLogic } from "@tanstack/react-form";
import { z } from "zod";
import { TimeZoneCombobox } from "@/client/components/TimeZoneCombobox";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Field, FieldLabel } from "@/client/components/ui/field";
import type { ApiKeySetupProps } from "@/client/features/analytics/ApiKeyConnectionCard";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import {
  AnalyticsSetupProblem,
  PLAUSIBLE_CLOUD_HOST,
} from "@/shared/analytics";
import { connectPlausible } from "@/serverFunctions/plausible";

// Plausible setup in one step: Plausible's Stats API names a site by its
// domain and can't list sites on Community Edition, so the member types it,
// with the site's time zone, which the Stats API doesn't return.

enum Location {
  Cloud = "cloud",
  SelfHosted = "self_hosted",
}

const PROBLEM_KEYS: Record<AnalyticsSetupProblem, string> = {
  [AnalyticsSetupProblem.HostRejected]:
    "analytics.plausible.problems.host_rejected",
  [AnalyticsSetupProblem.SelfHostedUnavailable]:
    "analytics.plausible.problems.self_hosted_unavailable",
  // Plausible answers the same way for a wrong key and a site it can't read.
  [AnalyticsSetupProblem.KeyRejected]:
    "analytics.plausible.problems.key_rejected",
  [AnalyticsSetupProblem.PlanRequired]:
    "analytics.plausible.problems.plan_required",
  [AnalyticsSetupProblem.SiteNotFound]:
    "analytics.plausible.problems.site_not_found",
  [AnalyticsSetupProblem.Unreachable]:
    "analytics.plausible.problems.unreachable",
};

// Behind an Every App gateway the gateway holds the key, so none is entered.
const setupSchema = (keyOnGateway: boolean, t: (key: string) => string) =>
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
              t("analytics.plausible.api_key_invalid"),
            ),
      siteDomain: z
        .string()
        .trim()
        .regex(
          /^[-./_:\p{L}\d]{1,253}$/u,
          t("analytics.plausible.site_domain_invalid"),
        ),
      timeZone: z.string().min(1),
    })
    .refine(
      (value) =>
        value.location !== Location.SelfHosted || value.host.length > 0,
      { path: ["host"], message: t("analytics.plausible.host_required") },
    );

export function PlausibleSetupForm({
  projectId,
  keyOnGateway,
  secondaryAction,
  onConnected,
}: ApiKeySetupProps) {
  const { t } = useLocale();
  const [formError, setFormError] = useState<string | null>(null);
  const locations = [
    { value: Location.Cloud, label: t("analytics.plausible.location_cloud") },
    {
      value: Location.SelfHosted,
      label: t("analytics.plausible.location_self_hosted"),
    },
  ];
  const defaultValues: {
    location: Location;
    host: string;
    apiKey: string;
    siteDomain: string;
    timeZone: string;
  } = {
    location: Location.Cloud,
    host: "",
    apiKey: "",
    siteDomain: "",
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: setupSchema(keyOnGateway, t) },
    onSubmit: async ({ value }) => {
      setFormError(null);
      const result = await connectPlausible({
        data: {
          projectId,
          host:
            value.location === Location.SelfHosted
              ? value.host.trim()
              : PLAUSIBLE_CLOUD_HOST,
          apiKey: keyOnGateway ? null : value.apiKey.trim(),
          siteDomain: value.siteDomain.trim(),
          timeZone: value.timeZone,
        },
      }).catch((error: unknown) => {
        setFormError(getStandardErrorMessage(error));
        return null;
      });
      if (!result) return;
      if (result.ok) {
        onConnected();
        return;
      }
      const message = t(PROBLEM_KEYS[result.problem]);
      if (result.problem === AnalyticsSetupProblem.HostRejected)
        form.setErrorMap({ onSubmit: { fields: { host: message } } });
      else setFormError(message);
    },
  });

  return (
    <form.AppForm>
      <form.Form className="o-an-form">
        <form.AppField name="location">
          {(field) => (
            <field.SelectField
              label={t("analytics.plausible.instance_label")}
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
                    label={t("analytics.plausible.host_label")}
                    placeholder={t("analytics.plausible.host_placeholder")}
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
                label={t("analytics.plausible.api_key_label")}
                type="password"
                autoComplete="off"
                description={t("analytics.plausible.api_key_desc")}
              />
            )}
          </form.AppField>
        )}
        <form.AppField name="siteDomain">
          {(field) => (
            <field.TextField
              label={t("analytics.plausible.site_domain_label")}
              placeholder={t("analytics.plausible.site_domain_placeholder")}
              autoComplete="off"
              description={t("analytics.plausible.site_domain_desc")}
            />
          )}
        </form.AppField>
        <form.AppField name="timeZone">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="plausible-time-zone">
                {t("analytics.plausible.time_zone_label")}
              </FieldLabel>
              <TimeZoneCombobox
                id="plausible-time-zone"
                value={field.state.value}
                onChange={field.handleChange}
              />
            </Field>
          )}
        </form.AppField>
        {formError ? (
          <p role="alert" className="o-ws-hint o-ws-error">
            {formError}
          </p>
        ) : null}
        <div className="o-an-form-actions">
          {secondaryAction}
          <form.SubmitButton>{t("analytics.common.connect")}</form.SubmitButton>
        </div>
      </form.Form>
    </form.AppForm>
  );
}
