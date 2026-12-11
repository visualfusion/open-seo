import {
  Link,
  Outlet,
  createFileRoute,
  useMatch,
} from "@tanstack/react-router";
import { cn } from "cn";
import { AuthPageCard, AuthPageShell } from "@/client/features/auth/AuthPage";
import { wordmarkPreloadLinks } from "@/client/components/Wordmark";
import { useHostedAuthRouteGuard } from "@/client/features/auth/useHostedAuthRouteGuard";
import { PageLoading } from "@/client/components/Spinner";
import { btnClass } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { usesBetterAuthClient } from "@/lib/auth-mode";

export const Route = createFileRoute("/_authenticated")({
  head: () => ({ links: wordmarkPreloadLinks }),
  component: AuthenticatedShellLayout,
});

function AuthenticatedShellLayout() {
  const { t } = useLocale();
  const authGate = useHostedAuthRouteGuard();
  const isOAuthConsent = Boolean(
    useMatch({ from: "/_authenticated/oauth-consent", shouldThrow: false }),
  );

  // MCP consent works wherever the app has its own accounts (hosted and
  // password self-hosts); every other page under this layout is hosted-only.
  const isAvailable = isOAuthConsent
    ? usesBetterAuthClient()
    : authGate.isHostedMode;
  if (!isAvailable) {
    return (
      <AuthPageShell>
        <AuthPageCard
          title={t("auth.details.not_available")}
          helperText={t("auth.details.page_unavailable")}
        >
          <Link to="/" className={cn(btnClass("secondary", "lg"), "w-full")}>
            {t("auth.auth_error.back_to_openseo")}
          </Link>
        </AuthPageCard>
      </AuthPageShell>
    );
  }

  if (!authGate.canRenderAuthenticatedContent) {
    return <PageLoading />;
  }

  return (
    <AuthPageShell>
      <Outlet />
    </AuthPageShell>
  );
}
