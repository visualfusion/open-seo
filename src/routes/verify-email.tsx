import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Btn, Spinner } from "@/client/components/optic";
import {
  AuthPageCard,
  AuthPageShell,
  authRedirectSearchSchema,
} from "@/client/features/auth/AuthPage";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import { captureClientEvent } from "@/client/lib/posthog";
import { authClient, useSession } from "@/lib/auth-client";
import {
  isEmailVerificationBypassed,
  isHostedClientAuthMode,
} from "@/lib/auth-mode";
import { getSignInSearch, normalizeAuthRedirect } from "@/lib/auth-redirect";
import { z } from "zod";
import { wordmarkPreloadLinks } from "@/client/components/Wordmark";
import { pageHead } from "@/client/lib/pageHead";

const verificationIssueSchema = z
  .enum(["invalid_token", "token_expired", "user_not_found", "unknown"])
  .catch("unknown");

const verifyEmailSearchSchema = authRedirectSearchSchema.extend({
  error: z.string().optional(),
  email: z.string().optional(),
});

export const Route = createFileRoute("/verify-email")({
  head: () => ({
    ...pageHead(getTranslation("auth.verify_email.title")),
    links: wordmarkPreloadLinks,
  }),
  validateSearch: verifyEmailSearchSchema,
  component: VerifyEmailPage,
});

function getVerificationErrorMessage(
  error: string | undefined,
  t: (key: string) => string,
) {
  switch ((error ?? "").toLowerCase()) {
    case "invalid_token":
      return t("auth.verify_email.invalid_token");
    case "token_expired":
      return t("auth.verify_email.token_expired");
    case "user_not_found":
      return t("auth.verify_email.user_not_found");
    default:
      return error ? t("auth.verify_email.unknown_error") : null;
  }
}

function getVerifyEmailPageCopy({
  isHostedMode,
  errorMessage,
  isPending,
  isRedirecting,
  email,
  t,
}: {
  isHostedMode: boolean;
  errorMessage: string | null;
  isPending: boolean;
  isRedirecting: boolean;
  email: string | undefined;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  if (!isHostedMode) {
    return {
      title: t("auth.verify_email.title"),
      helperText: t("auth.verify_email.unavailable_helper"),
    };
  }

  // The reason sits where every auth page explains itself, like an expired
  // reset link; the card below offers the way out.
  if (errorMessage) {
    return {
      title: t("auth.verify_email.failed_title"),
      helperText: errorMessage,
    };
  }

  if (isRedirecting) {
    return {
      title: t("auth.verify_email.confirmed_title"),
      helperText: t("auth.verify_email.confirmed_helper"),
    };
  }

  if (isPending) {
    return {
      title: t("auth.verify_email.title"),
      helperText: t("auth.verify_email.checking_helper"),
    };
  }

  // Default: the user just signed up (or reloaded this page) and still needs to
  // click the verification link. There is never a sign-in CTA here — an
  // unverified hosted user would be bounced straight back by the verification
  // gate.
  return {
    title: t("auth.verify_email.verify_your_email"),
    helperText: email
      ? t("auth.verify_email.sent_to_email", { email })
      : t("auth.verify_email.check_inbox"),
  };
}

function VerifyEmailPage() {
  const { t } = useLocale();
  const search = Route.useSearch();
  const redirectTo = normalizeAuthRedirect(search.redirect);
  const isHostedMode = isHostedClientAuthMode();
  const { data: session, isPending } = useSession();
  const bypassEmailVerification = isEmailVerificationBypassed();
  const errorMessage = getVerificationErrorMessage(search.error, t);
  const verificationIssueType = search.error
    ? verificationIssueSchema.parse(search.error)
    : null;
  const email = search.email ?? session?.user?.email;
  const isVerified = !!session?.user?.emailVerified;
  const [isResending, setIsResending] = useState(false);
  // Verified (or bypass) users are sent on to the app by the effect below; until
  // that lands we show the redirecting state instead of the resend prompt.
  const isRedirecting =
    isVerified || (bypassEmailVerification && Boolean(session?.user?.id));
  const isWaiting = !errorMessage && (isPending || isRedirecting);
  // A broken or expired link gets a new email the same way as the first one;
  // only an account that no longer exists can't.
  const canResend =
    Boolean(email) && verificationIssueType !== "user_not_found";
  const pageCopy = getVerifyEmailPageCopy({
    isHostedMode,
    errorMessage,
    isPending,
    isRedirecting,
    email,
    t,
  });

  useEffect(() => {
    if (
      isPending ||
      (!isVerified && !(bypassEmailVerification && session?.user?.id))
    ) {
      return;
    }

    if (isVerified) {
      captureClientEvent("auth:verification_success", {
        redirect_to: redirectTo,
      });
    }

    // Full page reload instead of client-side navigation: the auth→app
    // transition needs a clean server-side load so that all server function
    // handlers are freshly registered (client-side nav during Vite HMR can
    // hit the server before updated handlers are ready, causing
    // "action is not a function" errors).
    window.location.replace(redirectTo);
  }, [
    bypassEmailVerification,
    isPending,
    isVerified,
    redirectTo,
    session?.user?.id,
  ]);

  useEffect(() => {
    if (!verificationIssueType) {
      return;
    }

    captureClientEvent("auth:verification_issue", {
      issue_type: verificationIssueType,
    });
  }, [verificationIssueType]);

  async function handleResend() {
    if (!email) return;
    setIsResending(true);
    try {
      const callbackURL = new URL("/verify-email", window.location.origin);
      if (redirectTo !== "/")
        callbackURL.searchParams.set("redirect", redirectTo);
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL: callbackURL.toString(),
      });
      if (result.error) {
        toast.error(
          result.error.message || t("auth.verify_email.resend_failed"),
        );
        return;
      }
      captureClientEvent("auth:verification_resend");
      toast.success(t("auth.verify_email.resent_toast"));
    } catch {
      toast.error(t("auth.verify_email.resend_failed_retry"));
    } finally {
      setIsResending(false);
    }
  }

  return (
    <AuthPageShell>
      <AuthPageCard
        title={pageCopy.title}
        helperText={pageCopy.helperText}
        footer={
          <p>
            <Link
              to="/sign-in"
              search={getSignInSearch(redirectTo)}
              className="o-auth-link o-auth-link-quiet"
            >
              {t("auth.common.back_to_sign_in")}
            </Link>
          </p>
        }
      >
        {!isHostedMode ? null : isWaiting ? (
          <div className="flex justify-center py-4">
            <Spinner label={t("ui.details.loading")} />
          </div>
        ) : canResend ? (
          <Btn
            size="lg"
            className="w-full"
            pending={isResending}
            onClick={() => void handleResend()}
          >
            {isResending
              ? t("auth.verify_email.resending")
              : t("auth.verify_email.resend")}
          </Btn>
        ) : null}
      </AuthPageCard>
    </AuthPageShell>
  );
}
