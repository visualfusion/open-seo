import { Link, createFileRoute } from "@tanstack/react-router";
import { useAppForm } from "@/client/components/form/useAppForm";
import { cn } from "cn";
import { Btn, btnClass } from "@/client/components/optic";
import {
  AuthPageCard,
  AuthPageShell,
  authRedirectSearchSchema,
} from "@/client/features/auth/AuthPage";
import { Note } from "@/client/features/settings/optic/layout";
import { passwordSchema } from "@/client/features/auth/passwordSchema";
import { getFormError } from "@/client/lib/forms";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import { authClient } from "@/lib/auth-client";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import { getSignInSearch, normalizeAuthRedirect } from "@/lib/auth-redirect";
import { z } from "zod";
import { wordmarkPreloadLinks } from "@/client/components/Wordmark";
import { pageHead } from "@/client/lib/pageHead";

const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    error: () => getTranslation("auth.sign_up.passwords_mismatch"),
    path: ["confirmPassword"],
  });

const resetPasswordSearchSchema = authRedirectSearchSchema.extend({
  error: z.string().optional(),
  token: z.string().optional(),
});

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    ...pageHead(getTranslation("auth.reset_password.title")),
    links: wordmarkPreloadLinks,
  }),
  validateSearch: resetPasswordSearchSchema,
  component: ResetPasswordPage,
});

function getResetPasswordErrorMessage(
  error: string | undefined,
  t: (key: string) => string,
) {
  switch ((error ?? "").toLowerCase()) {
    case "invalid_token":
      return t("auth.reset_password.invalid_token");
    case "token_expired":
      return t("auth.reset_password.token_expired");
    default:
      return error ? t("auth.reset_password.generic_error") : null;
  }
}

function getResetPasswordPageCopy({
  isHostedMode,
  isComplete,
  routeError,
  hasToken,
  t,
}: {
  isHostedMode: boolean;
  isComplete: boolean;
  routeError: string | null;
  hasToken: boolean;
  t: (key: string) => string;
}) {
  if (!isHostedMode) {
    return {
      title: t("auth.reset_password.title"),
      helperText: t("auth.reset_password.unavailable_helper"),
    };
  }

  if (isComplete) {
    return {
      title: t("auth.reset_password.updated_title"),
      helperText: t("auth.reset_password.updated_helper"),
    };
  }

  if (routeError || !hasToken) {
    return {
      title: t("auth.reset_password.expired_title"),
      helperText: routeError || t("auth.reset_password.invalid_token"),
    };
  }

  return {
    title: t("auth.reset_password.title"),
    helperText: t("auth.reset_password.choose_helper"),
  };
}

function ResetPasswordPage() {
  const { t } = useLocale();
  const search = Route.useSearch();
  const redirectTo = normalizeAuthRedirect(search.redirect);
  const isHostedMode = isHostedClientAuthMode();
  const routeError = getResetPasswordErrorMessage(search.error, t);
  const token = search.token;
  const form = useAppForm({
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
    validators: {
      onSubmit: resetPasswordSchema,
    },
    // The form only renders when the URL carries a token.
    onSubmit: async ({ formApi, value }) => {
      try {
        const result = await authClient.resetPassword({
          newPassword: value.password,
          token,
        });

        if (result.error) {
          formApi.setErrorMap({
            onSubmit: {
              form:
                result.error.code === "INVALID_TOKEN" || !result.error.message
                  ? t("auth.details.reset_invalid_token_retry")
                  : result.error.message,
              fields: {},
            },
          });
          return;
        }
      } catch {
        formApi.setErrorMap({
          onSubmit: {
            form: t("auth.reset_password.failed_retry"),
            fields: {},
          },
        });
      }
    },
  });

  return (
    <AuthPageShell>
      <form.Subscribe
        selector={(state) => ({
          isComplete: state.isSubmitSuccessful && !state.errorMap.onSubmit,
          submitError: state.errorMap.onSubmit,
          isSubmitting: state.isSubmitting,
        })}
      >
        {({ isComplete, submitError, isSubmitting }) => {
          const errorMessage = getFormError(submitError);
          const pageCopy = getResetPasswordPageCopy({
            isHostedMode,
            isComplete,
            routeError,
            hasToken: !!token,
            t,
          });

          return (
            <AuthPageCard
              title={pageCopy.title}
              helperText={pageCopy.helperText}
              footer={
                isComplete ? undefined : (
                  <p>
                    <Link
                      to="/sign-in"
                      search={getSignInSearch(redirectTo)}
                      className="o-auth-link o-auth-link-quiet"
                    >
                      {t("auth.sign_in.title")}
                    </Link>
                  </p>
                )
              }
            >
              {!isHostedMode ? null : isComplete ? (
                <Link
                  to="/sign-in"
                  search={getSignInSearch(redirectTo)}
                  className={cn(btnClass("secondary", "lg"), "w-full")}
                >
                  {t("auth.reset_password.continue_sign_in")}
                </Link>
              ) : routeError || !token ? (
                <Link
                  to="/forgot-password"
                  search={getSignInSearch(redirectTo)}
                  className={cn(btnClass("secondary", "lg"), "w-full")}
                >
                  {t("auth.reset_password.request_new")}
                </Link>
              ) : (
                <form.AppForm>
                  <form.Form className="space-y-4">
                    <form.AppField name="password">
                      {(field) => (
                        <field.TextField
                          label={t("auth.reset_password.new_password_label")}
                          type="password"
                          placeholder={t(
                            "auth.reset_password.new_password_placeholder",
                          )}
                          autoComplete="new-password"
                          required
                        />
                      )}
                    </form.AppField>
                    <form.AppField name="confirmPassword">
                      {(field) => (
                        <field.TextField
                          label={t(
                            "auth.reset_password.confirm_password_label",
                          )}
                          type="password"
                          placeholder={t(
                            "auth.reset_password.confirm_password_placeholder",
                          )}
                          autoComplete="new-password"
                          required
                        />
                      )}
                    </form.AppField>

                    {errorMessage ? (
                      <Note tone="bad">{errorMessage}</Note>
                    ) : null}
                    <Btn
                      type="submit"
                      size="lg"
                      className="w-full"
                      pending={isSubmitting}
                    >
                      {isSubmitting
                        ? t("auth.reset_password.submitting")
                        : t("auth.reset_password.submit")}
                    </Btn>
                  </form.Form>
                </form.AppForm>
              )}
            </AuthPageCard>
          );
        }}
      </form.Subscribe>
    </AuthPageShell>
  );
}
