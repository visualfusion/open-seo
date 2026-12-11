import { Link, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { cn } from "cn";
import { btnClass } from "@/client/components/optic";
import { AuthPageCard, AuthPageShell } from "@/client/features/auth/AuthPage";
import { googleAuthErrorCopy } from "@/client/features/integrations/googleAuthErrorCopy";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import { wordmarkPreloadLinks } from "@/client/components/Wordmark";
import { pageHead } from "@/client/lib/pageHead";

const authErrorSearchSchema = z.object({
  error: z.string().optional(),
});

export const Route = createFileRoute("/auth-error")({
  head: () => ({
    ...pageHead(getTranslation("auth.details.connection_error")),
    links: wordmarkPreloadLinks,
  }),
  validateSearch: authErrorSearchSchema,
  component: AuthErrorPage,
});

/**
 * Landing page for OAuth failures that can't be routed back to the page that
 * started the flow: Better Auth sign-in failures (wired via
 * `onAPIError.errorURL` in auth.ts) and Search Console / Analytics callbacks
 * whose state can't be verified (googleOAuth.ts). Link failures that can be
 * attributed to a specific flow return to the connect surface instead.
 */
function AuthErrorPage() {
  const { t } = useLocale();
  const { error } = Route.useSearch();
  const copy = googleAuthErrorCopy(error ?? "unknown");

  return (
    <AuthPageShell>
      <AuthPageCard
        title={copy.title}
        helperText={copy.description}
        footer={
          error ? (
            <p className="o-auth-code">
              {t("auth.auth_error.code_label", { error })}
            </p>
          ) : undefined
        }
      >
        <Link to="/" className={cn(btnClass("secondary", "lg"), "w-full")}>
          {t("auth.auth_error.back_to_openseo")}
        </Link>
      </AuthPageCard>
    </AuthPageShell>
  );
}
