import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CheckIcon, UserIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { signOutAndRedirect, useSession } from "@/lib/auth-client";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import { clearLastProjectId } from "@/client/lib/active-project";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import { QueryState } from "@/client/components/QueryState";
import { cn } from "cn";
import { Btn, btnClass, CopyButton, Spinner } from "@/client/components/optic";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import { AuthPageCard } from "@/client/features/auth/AuthPage";
import { getAgentStarterPrompt } from "@/client/features/ai-mcp/agentStarterPrompt";
import { Note } from "@/client/features/settings/optic/layout";
import { organizationContextQueryOptions } from "@/client/features/team/organizationQueries";
import {
  getMcpConsentPrompt,
  getMcpConsentRequest,
} from "@/serverFunctions/mcp-connections";
import { switchOrganization } from "@/serverFunctions/organization";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import { pageHead } from "@/client/lib/pageHead";

export const Route = createFileRoute("/_authenticated/oauth-consent")({
  head: () => pageHead(getTranslation("auth.oauth_consent.title")),
  // Reads the authorize params from window.location, which only the browser
  // has.
  ssr: false,
  component: OAuthConsentPage,
});

const PERMISSION_KEYS = [
  "auth.details.oauth_perm_read",
  "auth.details.oauth_perm_run",
];

// Where the approval is sent. Only https is left out, so an app link or a
// plain http address never reads as a website.
function redirectTarget(redirectUri: string) {
  const url = new URL(redirectUri);
  return url.protocol === "https:" ? url.host : `${url.protocol}//${url.host}`;
}

function OAuthConsentPage() {
  const { t } = useLocale();
  const query = window.location.search;
  const requestQuery = useQuery({
    queryKey: ["mcpConsentRequest", query],
    queryFn: () => getMcpConsentRequest({ data: { query } }),
  });

  useEffect(() => {
    captureClientEvent("mcp:consent_viewed");
  }, []);

  return (
    // One column for the request and for the error that replaces it.
    <div className="flex w-full max-w-md flex-col items-center">
      <QueryState
        query={requestQuery}
        errorFallback={t("auth.oauth_consent.load_failed")}
        loading={<Spinner label={t("ui.details.loading")} />}
      >
        {(request) => <ConsentRequest query={query} request={request} />}
      </QueryState>
    </div>
  );
}

function ConsentRequest({
  query,
  request,
}: {
  query: string;
  request: Awaited<ReturnType<typeof getMcpConsentRequest>>;
}) {
  const { t } = useLocale();
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { data: organizationContext } = useQuery(
    organizationContextQueryOptions(),
  );
  const organizations = organizationContext?.organizations ?? [];
  const [pendingAction, setPendingAction] = useState<"allow" | "deny" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [appRedirectUrl, setAppRedirectUrl] = useState<string | null>(null);
  const { data: experiment } = useQuery({
    queryKey: ["mcpConsentPrompt", session?.user.id],
    queryFn: () => getMcpConsentPrompt(),
    enabled:
      request.hasMcpScope &&
      isHostedClientAuthMode() &&
      Boolean(session?.user.id),
    retry: false,
    gcTime: 0,
  });
  const showPrompt =
    !request.hasMcpScope || pendingAction || appRedirectUrl || error
      ? undefined
      : experiment?.showPrompt;

  useEffect(() => {
    if (showPrompt !== undefined) {
      captureClientEvent("mcp:consent_prompt_exposure", {
        prompt_shown: showPrompt,
      });
    }
  }, [showPrompt]);

  // The grant binds to the session's active workspace when Allow is clicked,
  // so switching here is the same switch as the account menu's and carries
  // over to the app.
  const switchWorkspace = useMutation({
    mutationFn: (organizationId: string) =>
      switchOrganization({ data: { organizationId } }),
    onMutate: () => setError(null),
    onSuccess: async () => {
      // The remembered project belongs to the old workspace.
      clearLastProjectId();
      await queryClient.invalidateQueries(organizationContextQueryOptions());
    },
    onError: (switchError) => setError(getStandardErrorMessage(switchError)),
  });

  async function respond(accept: boolean) {
    setError(null);
    setPendingAction(accept ? "allow" : "deny");
    if (!accept) {
      captureClientEvent("mcp:consent_denied");
    }

    try {
      const response = await fetch("/api/oauth/consent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ accept, query }),
      });
      const data: {
        redirectTo?: string;
        error?: string;
      } = await response.json();

      if (!response.ok) {
        setError(data.error ?? t("auth.oauth_consent.failed"));
      } else if (data.redirectTo) {
        window.location.assign(data.redirectTo);
        // An app link like claude:// hands off to the desktop app and leaves
        // this page in place, so offer a link in case the handoff was missed.
        if (/^https?:/i.test(data.redirectTo)) return;
        setAppRedirectUrl(data.redirectTo);
      } else {
        setError(t("auth.oauth_consent.no_redirect"));
      }
    } catch {
      setError(t("auth.oauth_consent.unreachable"));
    }
    setPendingAction(null);
  }

  return (
    <AuthPageCard
      title={t("auth.oauth_consent.allow_app_title", {
        app: request.clientName ?? t("auth.oauth_consent.this_app"),
      })}
      footer={showPrompt ? <ConsentStarterPrompt /> : null}
    >
      <div className="flex items-center gap-3">
        <div className="o-auth-avatar">
          <UserIcon aria-hidden />
        </div>
        {/* _authenticated only renders this page with a signed-in user. */}
        <div className="min-w-0 flex-1 truncate font-medium">
          {session?.user.email}
        </div>
        {/* Signing in again comes back to this same request. */}
        <button
          type="button"
          className="o-auth-link o-auth-link-accent"
          disabled={pendingAction !== null}
          onClick={() => signOutAndRedirect()}
        >
          Switch account
        </button>
      </div>

      <dl className="o-auth-facts space-y-3">
        <div className="flex items-center justify-between gap-4">
          <dt className="o-auth-text shrink-0">
            {t("auth.oauth_consent.redirects_to")}
          </dt>
          <dd className="truncate font-medium" title={request.redirectUri}>
            {redirectTarget(request.redirectUri)}
          </dd>
        </div>
        {/* The grant is bound to the active workspace. Which one only
            matters to people in more than one, the same rule as the account
            menu switcher and the Settings organization columns. */}
        {organizations.length > 1 ? (
          <div className="flex items-center justify-between gap-4">
            <dt className="o-auth-text shrink-0">
              {t("auth.oauth_consent.workspace")}
            </dt>
            <dd className="min-w-0">
              <Select
                items={organizations.map((organization) => ({
                  value: organization.organizationId,
                  label: organization.organizationName,
                }))}
                value={organizationContext?.organizationId ?? null}
                disabled={switchWorkspace.isPending || pendingAction !== null}
                onValueChange={(organizationId) => {
                  if (
                    organizationId &&
                    organizationId !== organizationContext?.organizationId
                  ) {
                    switchWorkspace.mutate(organizationId);
                  }
                }}
              >
                <SelectTrigger
                  size="sm"
                  aria-label={t("auth.oauth_consent.workspace")}
                  className="max-w-full font-medium"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {organizations.map((organization) => (
                    <SelectItem
                      key={organization.organizationId}
                      value={organization.organizationId}
                    >
                      {organization.organizationName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </dd>
          </div>
        ) : null}
      </dl>

      <ul className="o-auth-perms space-y-2 text-pretty">
        {PERMISSION_KEYS.map((key) => (
          <li key={key} className="flex gap-2.5">
            <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t(key)}
          </li>
        ))}
      </ul>

      {error ? <Note tone="bad">{error}</Note> : null}

      {appRedirectUrl ? (
        <div className="space-y-3 text-center">
          <p className="o-auth-text">{t("auth.oauth_consent.opening_app")}</p>
          <a
            href={appRedirectUrl}
            className={cn(btnClass("primary", "lg"), "w-full")}
          >
            {t("auth.oauth_consent.open_app")}
          </a>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Btn
            variant="primary"
            size="lg"
            className="w-full"
            pending={pendingAction === "allow"}
            disabled={pendingAction !== null || switchWorkspace.isPending}
            onClick={() => void respond(true)}
          >
            {t("auth.oauth_consent.allow")}
          </Btn>
          <Btn
            size="lg"
            className="w-full"
            pending={pendingAction === "deny"}
            disabled={pendingAction !== null}
            onClick={() => void respond(false)}
          >
            {t("auth.oauth_consent.deny")}
          </Btn>
        </div>
      )}
    </AuthPageCard>
  );
}

function ConsentStarterPrompt() {
  const { t } = useLocale();
  const { question, prompt } = getAgentStarterPrompt(null);
  return (
    <div className="o-consent-prompt">
      <div className="flex flex-wrap items-center justify-between gap-x-1">
        {t("ui.details.consent_after_connecting")}
        <CopyButton
          variant="quiet"
          value={`${prompt} If you don’t know which site I mean, ask me for the domain first.`}
          label={t("ui.details.agent_copy_prompt")}
          successMessage={t("ui.details.agent_prompt_copied")}
          onCopy={() => captureClientEvent("mcp:consent_prompt_copy")}
        />
      </div>
      <p>{question}</p>
    </div>
  );
}
