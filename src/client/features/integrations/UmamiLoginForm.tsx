import { useId } from "react";
import { useMutation } from "@tanstack/react-query";
import { revalidateLogic } from "@tanstack/react-form";
import { z } from "zod";
import { useFieldContext } from "@/client/components/form/formContext";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Btn } from "@/client/components/optic";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/client/components/ui/field";
import { Textarea } from "@/client/components/ui/textarea";
import { getFieldError } from "@/client/lib/forms";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import { saveUmamiInstance } from "@/serverFunctions/umami";
import {
  MAX_UMAMI_CUSTOM_HEADERS,
  normalizeUmamiBaseUrl,
  umamiHeaderSchema,
  type UmamiHeader,
} from "@/shared/umami";

type SavedLogin = Extract<
  Awaited<ReturnType<typeof saveUmamiInstance>>,
  { instance: unknown }
>;

/** One `Name: value` header per line. Returns an error message instead when
 *  a line doesn't parse, so the form can show it under the field. */
function parseHeaderLines(text: string): UmamiHeader[] | string {
  const headers: UmamiHeader[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const separator = line.indexOf(":");
    const parsed = umamiHeaderSchema.safeParse({
      name: separator > 0 ? line.slice(0, separator) : line,
      value: separator > 0 ? line.slice(separator + 1) : "",
    });
    if (!parsed.success) {
      return `${line.trim()}: ${parsed.error.issues[0]?.message ?? "invalid header"}`;
    }
    headers.push(parsed.data);
  }
  if (headers.length > MAX_UMAMI_CUSTOM_HEADERS) {
    return getTranslation(
      "integrations.details.add_at_most_value_headers",
      undefined,
      { v1: MAX_UMAMI_CUSTOM_HEADERS },
    );
  }
  return headers;
}

const loginSchema = z
  .object({
    baseUrl: z
      .string()
      .trim()
      .min(1, "Enter your Umami URL.")
      .refine(
        (value) => normalizeUmamiBaseUrl(value) !== null,
        "Enter a URL like https://analytics.example.com.",
      ),
    authType: z.enum(["password", "api_key"]),
    username: z.string().trim(),
    secret: z.string().min(1, "Enter the password or API key."),
    headers: z.string().superRefine((value, ctx) => {
      const parsed = parseHeaderLines(value);
      if (typeof parsed === "string") {
        ctx.addIssue({ code: "custom", message: parsed });
      }
    }),
  })
  .refine(
    (value) => value.authType === "api_key" || value.username.length > 0,
    { path: ["username"], message: "Enter the Umami username." },
  );

function HeadersTextareaField({
  label,
  description,
  placeholder,
}: {
  label: string;
  description: string;
  placeholder: string;
}) {
  const field = useFieldContext<string>();
  const id = useId();
  const error = getFieldError(field.state.meta.errors);
  const descriptionId = `${id}-description`;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ");

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        name={field.name}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        placeholder={placeholder}
        className="font-mono"
        autoComplete="off"
        data-ph-mask
        rows={3}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      <FieldDescription id={descriptionId}>{description}</FieldDescription>
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </Field>
  );
}

/**
 * Adds an Umami login for the organization. The server signs in and lists
 * the websites before saving, so a wrong URL, password, or proxy header shows
 * up here instead of on the dashboard.
 */
export function UmamiLoginForm({
  projectId,
  onSaved,
}: {
  projectId: string;
  onSaved: (result: SavedLogin) => void;
}) {
  const { t } = useLocale();
  const saveMutation = useMutation({
    mutationFn: (values: z.infer<typeof loginSchema>) => {
      const headers = parseHeaderLines(values.headers);
      return saveUmamiInstance({
        data: {
          projectId,
          baseUrl: values.baseUrl,
          authType: values.authType,
          username:
            values.authType === "password" ? values.username : undefined,
          secret: values.secret,
          headers: typeof headers === "string" ? [] : headers,
        },
      });
    },
  });

  const authTypes = [
    { value: "password", label: t("umami.auth_password") },
    { value: "api_key", label: t("umami.auth_api_key") },
  ] as const;

  const form = useAppForm({
    defaultValues: {
      baseUrl: "",
      authType: "password" as "password" | "api_key",
      username: "",
      secret: "",
      headers: "",
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: loginSchema },
    onSubmit: async ({ value, formApi }) => {
      const result = await saveMutation.mutateAsync(value);
      if ("problem" in result) {
        const field =
          result.problem.code === "umami_auth_failed" ||
          result.problem.code === "umami_two_factor_required"
            ? "secret"
            : "baseUrl";
        formApi.setErrorMap({
          onSubmit: { fields: { [field]: result.problem.message } },
        });
        return;
      }
      onSaved(result);
    },
  });

  return (
    <form.AppForm>
      <form.Form className="space-y-3">
        <form.AppField name="baseUrl">
          {(field) => (
            <field.TextField
              label={t("umami.url_label")}
              description={t(
                "integrations.details.the_address_you_open_cloud_use",
              )}
              placeholder="https://analytics.example.com"
              autoComplete="off"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="authType">
          {(field) => (
            <field.SelectField
              label={t("umami.auth_type_label")}
              items={authTypes}
            />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values.authType}>
          {(authType) =>
            authType === "password" ? (
              <form.AppField name="username">
                {(field) => (
                  <field.TextField
                    label={t("umami.username_label")}
                    description={t(
                      "integrations.details.a_view_only_umami_factor_sign",
                    )}
                    autoComplete="off"
                    required
                  />
                )}
              </form.AppField>
            ) : null
          }
        </form.Subscribe>
        <form.Subscribe selector={(state) => state.values.authType}>
          {(authType) => (
            <form.AppField name="secret">
              {(field) => (
                <field.TextField
                  label={
                    authType === "password"
                      ? t("umami.password_label")
                      : t("umami.api_key_label")
                  }
                  type="password"
                  autoComplete="off"
                  data-ph-mask
                  required
                />
              )}
            </form.AppField>
          )}
        </form.Subscribe>
        <form.AppField name="headers">
          {() => (
            <HeadersTextareaField
              label={t("umami.headers_label")}
              description={t("umami.headers_help")}
              placeholder={t("umami.headers_placeholder")}
            />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Btn
              type="submit"
              variant="primary"
              size="sm"
              pending={isSubmitting}
            >
              {isSubmitting ? t("umami.signing_in") : t("umami.submit")}
            </Btn>
          )}
        </form.Subscribe>
      </form.Form>
    </form.AppForm>
  );
}
