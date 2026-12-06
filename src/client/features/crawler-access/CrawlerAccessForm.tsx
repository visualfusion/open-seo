import { useId } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { revalidateLogic } from "@tanstack/react-form";
import { useAppForm } from "@/client/components/form/useAppForm";
import { useFieldContext } from "@/client/components/form/formContext";
import { Spinner } from "@/client/components/optic";
import { getFieldError } from "@/client/lib/forms";
import { useAuditCapabilities } from "@/client/features/audit/shared";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { saveCrawlerCredential } from "@/serverFunctions/crawlerAccess";
import {
  isCrawlerAccessExpired,
  parseSignatureExpiry,
} from "@/shared/crawler-access";
import { useLocale } from "@/client/lib/i18n";

export const crawlerCredentialsQueryKey = ["crawler-credentials"];
export const saveCrawlerCredentialMutationKey = ["save-crawler-credential"];

/**
 * CRAWLER_ACCESS_SECRET is optional on Every App and on self-hosts, so the form
 * and the Shopify crawl warning say how to set it instead of failing on save.
 */
export function CrawlerAccessSetupHint() {
  const { t } = useLocale();
  if (isEveryAppClientAuthMode()) {
    return (
      <>
        {t("settings.details.crawler_setup_hint_everyapp_before")}
        <code>CRAWLER_ACCESS_SECRET</code>
        {t("settings.details.crawler_setup_hint_everyapp_with")}
        <code>
          pnpm everyapp secret set CRAWLER_ACCESS_SECRET --app openseo
        </code>
        .
      </>
    );
  }
  return (
    <>
      {t("settings.details.crawler_setup_hint_selfhost_before")}
      <code>CRAWLER_ACCESS_SECRET</code>
      {t("settings.details.crawler_setup_hint_selfhost_after")}
    </>
  );
}

/** Whether to show the setup hint, once the server has said. */
export function useCrawlerAccessNeedsSetup(projectId: string) {
  return useAuditCapabilities(projectId).data?.canStoreCrawlerAccess === false;
}

/**
 * The two values a merchant copies out of Shopify admin. `Signature-Agent` is
 * a constant we add ourselves, so it is not asked for here.
 */
export function CrawlerAccessForm({
  projectId,
  initialHost,
  lockHost = false,
  onSaved,
}: {
  /** The project (website) the signature is stored on. */
  projectId: string;
  initialHost: string;
  lockHost?: boolean;
  onSaved?: () => void;
}) {
  const { t } = useLocale();
  const signatureSchema = z.object({
    host: z
      .string()
      .trim()
      .min(1, t("settings.crawler_access.form.domain_required")),
    signatureInput: z
      .string()
      .trim()
      .min(1, t("settings.crawler_access.form.input_required"))
      .refine(
        (value) => !isCrawlerAccessExpired(parseSignatureExpiry(value)),
        t("settings.crawler_access.form.input_expired"),
      ),
    signature: z
      .string()
      .trim()
      .min(1, t("settings.crawler_access.form.sig_required")),
  });
  const queryClient = useQueryClient();

  const saveMutation = useMutation({
    mutationKey: saveCrawlerCredentialMutationKey,
    mutationFn: (values: z.infer<typeof signatureSchema>) =>
      saveCrawlerCredential({
        data: { projectId, ...values },
      }),
    onSuccess: async (result) => {
      if ("problem" in result) return;
      await queryClient.invalidateQueries({
        queryKey: crawlerCredentialsQueryKey,
      });
      toast.success(
        t("settings.crawler_access.form.success", {
          host: result.credential.host,
        }),
      );
      onSaved?.();
    },
  });

  const form = useAppForm({
    defaultValues: { host: initialHost, signatureInput: "", signature: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: signatureSchema },
    onSubmit: async ({ value, formApi }) => {
      const result = await saveMutation.mutateAsync(value);
      if ("problem" in result) {
        const { problem } = result;
        formApi.setErrorMap({
          onSubmit: {
            fields: {
              signatureInput:
                problem.reason === "wrong_domain"
                  ? t("settings.crawler_access.form.err_wrong_domain", {
                      signedHost: problem.signedHost,
                      host: problem.host,
                    })
                  : t("settings.crawler_access.form.err_rejected", {
                      host: problem.host,
                    }),
            },
          },
        });
        return;
      }
      formApi.reset({ ...value, signatureInput: "", signature: "" });
    },
  });

  if (useCrawlerAccessNeedsSetup(projectId)) {
    return (
      <p className="text-sm text-(--o-ink-2)">
        {t("settings.crawler_access.form.needs_setup")}{" "}
        <CrawlerAccessSetupHint />
      </p>
    );
  }

  return (
    <form.AppForm>
      <form.Form className="flex max-w-[520px] flex-col gap-4">
        {!lockHost ? (
          <form.AppField name="host">
            {() => (
              <SignatureField
                label={t("settings.crawler_access.form.domain_label")}
                placeholder={t(
                  "settings.crawler_access.form.domain_placeholder",
                )}
              />
            )}
          </form.AppField>
        ) : null}
        <form.AppField name="signatureInput">
          {() => (
            <SignatureField
              label={t("settings.crawler_access.form.input_label")}
              secret
              placeholder={t("settings.crawler_access.form.input_placeholder")}
            />
          )}
        </form.AppField>
        <form.AppField name="signature">
          {() => (
            <SignatureField
              label={t("settings.crawler_access.form.sig_label")}
              secret
              placeholder={t("settings.crawler_access.form.sig_placeholder")}
              hint={t("settings.crawler_access.form.sig_desc")}
            />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <div>
              <button
                type="submit"
                className="o-btn o-btn-primary o-sm"
                disabled={!projectId || isSubmitting}
              >
                {isSubmitting ? <Spinner size="xs" /> : null}
                {t("settings.crawler_access.form.submit")}
              </button>
            </div>
          )}
        </form.Subscribe>
      </form.Form>
    </form.AppForm>
  );
}

/** A label, an Optic text field, then its hint or error 10px below. */
function SignatureField({
  label,
  placeholder,
  hint,
  secret = false,
}: {
  label: string;
  placeholder: string;
  hint?: string;
  secret?: boolean;
}) {
  const field = useFieldContext<string>();
  const id = useId();
  const error = getFieldError(field.state.meta.errors);
  const noteId = error || hint ? `${id}-note` : undefined;
  return (
    <div className="flex flex-col">
      <label
        htmlFor={id}
        className="pb-1.5 text-[13px] leading-5 font-medium text-(--o-ink)"
      >
        {label}
      </label>
      <span
        className="o-field"
        style={
          error ? { boxShadow: "inset 0 0 0 1px var(--o-bad)" } : undefined
        }
      >
        <input
          id={id}
          name={field.name}
          type={secret ? "password" : "text"}
          autoComplete="off"
          spellCheck={false}
          data-ph-mask={secret ? true : undefined}
          required
          // Inline: the field's own rule resets the font.
          style={{ fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace" }}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={noteId}
          value={field.state.value}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
        />
      </span>
      {error ? (
        <p
          id={noteId}
          role="alert"
          className="pt-2.5 pl-2.5 text-xs leading-4 text-(--o-bad)"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={noteId}
          className="pt-2.5 pl-2.5 text-xs leading-4 text-(--o-ink-2)"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
