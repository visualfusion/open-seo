import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { Btn, btnClass, Spinner } from "@/client/components/optic";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { AuthPageCard, AuthPageShell } from "@/client/features/auth/AuthPage";
import { Note } from "@/client/features/settings/optic/layout";
import { clearLastProjectId } from "@/client/lib/active-project";
import { captureClientEvent } from "@/client/lib/posthog";
import { authClient, signOutAndRedirect, useSession } from "@/lib/auth-client";
import { usesBetterAuthClient } from "@/lib/auth-mode";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import { wordmarkPreloadLinks } from "@/client/components/Wordmark";
import { pageHead } from "@/client/lib/pageHead";

export const Route = createFileRoute("/accept-invitation/$id")({
  head: () => ({
    ...pageHead(getTranslation("auth.details.accept_invitation_page_title")),
    links: wordmarkPreloadLinks,
  }),
  beforeLoad: () => {
    if (!usesBetterAuthClient()) {
      throw notFound();
    }
  },
  component: AcceptInvitationPage,
});

function AcceptInvitationPage() {
  const { t } = useLocale();
  const { id } = Route.useParams();
  const { data: session, isPending: isSessionPending } = useSession();

  return (
    <AuthPageShell>
      {isSessionPending ? (
        <Spinner label={t("ui.details.loading")} />
      ) : session?.user ? (
        <InvitationCard invitationId={id} userEmail={session.user.email} />
      ) : (
        <SignedOutInvitationCard invitationId={id} />
      )}
    </AuthPageShell>
  );
}

// getInvitation requires a session matching the invited email, so a
// logged-out visitor gets a generic shell — no invitation details are
// exposed pre-auth by design.
function SignedOutInvitationCard({ invitationId }: { invitationId: string }) {
  const { t } = useLocale();
  const redirect = `/accept-invitation/${invitationId}`;

  return (
    <AuthPageCard title={t("auth.accept_invitation.youre_invited_title")}>
      <p className="o-auth-text">
        {t("auth.accept_invitation.signed_out_desc")}
      </p>
      <div className="flex flex-col gap-2">
        <Link
          to="/sign-up"
          search={{ redirect }}
          className={cn(btnClass("secondary", "lg"), "w-full")}
        >
          {t("auth.sign_up.submit")}
        </Link>
        <Link
          to="/sign-in"
          search={{ redirect }}
          className={cn(btnClass("quiet", "lg"), "w-full")}
        >
          {t("auth.sign_in.submit")}
        </Link>
      </div>
    </AuthPageCard>
  );
}

function InvitationCard({
  invitationId,
  userEmail,
}: {
  invitationId: string;
  userEmail: string;
}) {
  const { t } = useLocale();
  const [pendingAction, setPendingAction] = useState<
    "accept" | "decline" | null
  >(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [declined, setDeclined] = useState(false);

  const invitationQuery = useQuery({
    queryKey: ["invitation", invitationId],
    queryFn: async () => {
      const result = await authClient.organization.getInvitation({
        query: { id: invitationId },
      });
      if (result.error) {
        throw new Error(
          result.error.message || t("auth.accept_invitation.not_found"),
        );
      }
      return result.data;
    },
    retry: false,
  });

  async function handleAccept() {
    setActionError(null);
    setPendingAction("accept");
    try {
      const accepted = await authClient.organization.acceptInvitation({
        invitationId,
      });
      if (accepted.error) {
        setActionError(
          accepted.error.message || t("auth.accept_invitation.accept_failed"),
        );
        setPendingAction(null);
        return;
      }

      // Accepting updates the session row but not the session cookie cache;
      // setActive refreshes the cookie so the app opens in the joined org
      // immediately instead of after the cache expires. The invitation is
      // already accepted here, so a failed refresh must not report otherwise.
      await authClient.organization
        .setActive({
          organizationId: accepted.data.invitation.organizationId,
        })
        .catch(() => undefined);
      captureClientEvent("team:invitation_accept");
      // Full navigation: every cached query in this tab, and the remembered
      // project, belong to the old workspace.
      clearLastProjectId();
      window.location.assign("/");
    } catch {
      setActionError(t("auth.accept_invitation.accept_failed_retry"));
      setPendingAction(null);
    }
  }

  async function handleDecline() {
    setActionError(null);
    setPendingAction("decline");
    try {
      const result = await authClient.organization.rejectInvitation({
        invitationId,
      });
      if (result.error) {
        setActionError(
          result.error.message || t("auth.accept_invitation.decline_failed"),
        );
        setPendingAction(null);
        return;
      }
      captureClientEvent("team:invitation_decline");
      setDeclined(true);
    } catch {
      setActionError(t("auth.accept_invitation.decline_failed_retry"));
      setPendingAction(null);
    }
  }

  if (invitationQuery.isPending) {
    return (
      <AuthPageCard title={t("auth.accept_invitation.checking_title")}>
        <div className="flex justify-center py-4">
          <Spinner label={t("ui.details.loading")} />
        </div>
      </AuthPageCard>
    );
  }

  if (invitationQuery.isError) {
    return (
      <AuthPageCard title={t("auth.accept_invitation.unavailable_title")}>
        <p className="o-auth-text">
          {t("auth.accept_invitation.unavailable_desc_prefix")}
          <b data-ph-mask>{userEmail}</b>.
        </p>
        <p className="o-auth-text">
          {t("auth.accept_invitation.unavailable_desc_2")}
        </p>
        <div className="flex flex-col gap-2">
          <Btn
            size="lg"
            className="w-full"
            onClick={() => {
              // Signs out, then lands on sign-in with a redirect back to this
              // invitation (staying signed in would bounce straight back here).
              signOutAndRedirect();
            }}
          >
            {t("auth.accept_invitation.use_different_account")}
          </Btn>
          <Link to="/" className={cn(btnClass("quiet", "lg"), "w-full")}>
            {t("auth.accept_invitation.go_to_dashboard")}
          </Link>
        </div>
      </AuthPageCard>
    );
  }

  if (declined) {
    return (
      <AuthPageCard title={t("auth.accept_invitation.declined_title")}>
        <p className="o-auth-text">
          {t("auth.accept_invitation.declined_desc_prefix")}
          <b>{invitationQuery.data.organizationName}</b>
          {t("auth.accept_invitation.declined_desc_suffix")}
        </p>
        <Link to="/" className={cn(btnClass("quiet", "lg"), "w-full")}>
          {t("auth.accept_invitation.go_to_dashboard")}
        </Link>
      </AuthPageCard>
    );
  }

  return (
    <AuthPageCard title={t("auth.accept_invitation.join_title")}>
      <p className="o-auth-text">
        <b data-ph-mask>{invitationQuery.data.inviterEmail}</b>
        {t("auth.accept_invitation.invited_desc_middle")}
        <b>{invitationQuery.data.organizationName}</b>
        {t("auth.accept_invitation.invited_desc_suffix")}
      </p>
      {actionError ? <Note tone="bad">{actionError}</Note> : null}
      <div className="flex flex-col gap-2">
        <Btn
          size="lg"
          className="w-full"
          pending={pendingAction === "accept"}
          disabled={pendingAction !== null}
          onClick={() => void handleAccept()}
        >
          {pendingAction === "accept"
            ? t("auth.accept_invitation.joining")
            : t("auth.accept_invitation.accept")}
        </Btn>
        <Btn
          variant="quiet"
          size="lg"
          className="w-full"
          pending={pendingAction === "decline"}
          disabled={pendingAction !== null}
          onClick={() => void handleDecline()}
        >
          {pendingAction === "decline"
            ? t("auth.accept_invitation.declining")
            : t("auth.accept_invitation.decline")}
        </Btn>
      </div>
    </AuthPageCard>
  );
}
