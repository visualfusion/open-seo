import { useMutation } from "@tanstack/react-query";
import { revalidateLogic } from "@tanstack/react-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Btn, GlassDialog } from "@/client/components/optic";
import {
  ProjectAccessPicker,
  projectAccessSchema,
} from "@/client/features/team/ProjectAccessPicker";
import { getErrorCode } from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import { isHostedClientAuthMode, usesBetterAuthClient } from "@/lib/auth-mode";
import { sendTeamInvitation } from "@/serverFunctions/organization";
import { copyText } from "@/client/lib/clipboard";
import { getTranslation, useLocale } from "@/client/lib/i18n";

export function inviteErrorMessage(error: Error) {
  const code = getErrorCode(error);
  if (code === "RATE_LIMITED") {
    return getTranslation("team.invite_modal.rate_limited");
  }
  if (code === "UPSTREAM_UNAVAILABLE") {
    return getTranslation("team.invite_modal.upstream_error");
  }
  return getTranslation("team.invite_modal.send_error");
}

// Without an email transport (the standalone Docker edition) the server hands
// back the invitation link for the inviter to pass on; with one, it was sent.
export function announceInvitation(
  result: { invitationId: string; inviteUrl?: string },
  sentMessage: string,
) {
  if (!result.inviteUrl) {
    toast.success(sentMessage);
    return;
  }
  const inviteUrl = result.inviteUrl;
  void copyText(inviteUrl).then(
    () => toast.success(getTranslation("team.invite_modal.link_copied")),
    () =>
      toast.success(getTranslation("team.invite_modal.link_title"), {
        description: inviteUrl,
        duration: 20000,
      }),
  );
}

export function InviteTeammateModal({
  onClose,
  onInvited,
}: {
  onClose: () => void;
  onInvited: () => void;
}) {
  const { t } = useLocale();
  const inviteSchema = z.object({
    email: z.string().trim().email(t("team.invite_modal.email_invalid")),
    projectIds: projectAccessSchema,
  });
  // Server function (not authClient.inviteMember): it enforces the daily send
  // limits and fails visibly when the invite email doesn't send.
  const inviteMutation = useMutation({
    mutationFn: (data: { email: string; projectIds: string[] | null }) =>
      sendTeamInvitation({ data }),
    onSuccess: (result) => {
      captureClientEvent("team:invitation_send");
      announceInvitation(result, t("team.invite_modal.invitation_sent"));
      onInvited();
      onClose();
    },
    onError: (error: Error) => {
      if (getErrorCode(error) === "CONFLICT") {
        form.setErrorMap({
          onSubmit: {
            fields: { email: t("team.invite_modal.already_member") },
          },
        });
      } else {
        toast.error(inviteErrorMessage(error));
      }
      // An email-send failure still creates the pending row — show it.
      onInvited();
    },
  });

  const sharesLink = usesBetterAuthClient() && !isHostedClientAuthMode();

  const form = useAppForm({
    defaultValues: { email: "", projectIds: null as string[] | null },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: inviteSchema },
    onSubmit: ({ value }) =>
      inviteMutation.mutateAsync({
        email: value.email.trim(),
        projectIds: value.projectIds,
      }),
  });

  return (
    <GlassDialog
      title={t("team.invite_modal.title_optic")}
      description={
        sharesLink ? t("team.invite_modal.shares_link_desc") : undefined
      }
      busy={inviteMutation.isPending}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form>
          <div className="o-ws-fields">
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  label={t("team.invite_modal.email_short")}
                  type="email"
                  placeholder={t("team.invite_modal.email_placeholder_optic")}
                  required
                  autoFocus
                />
              )}
            </form.AppField>
            <form.Field name="projectIds">
              {(field) => (
                <ProjectAccessPicker
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
          </div>
          <div className="o-dialog-actions">
            <Btn
              variant="quiet"
              onClick={onClose}
              disabled={inviteMutation.isPending}
            >
              {t("team.invite_modal.cancel")}
            </Btn>
            <form.Subscribe
              selector={(state) => [
                state.values.projectIds?.length === 0,
                state.isSubmitting,
              ]}
            >
              {([noProjectsPicked, isSubmitting]) => (
                <Btn
                  type="submit"
                  variant="primary"
                  disabled={noProjectsPicked}
                  pending={isSubmitting}
                >
                  {t("team.invite_modal.send_invite")}
                </Btn>
              )}
            </form.Subscribe>
          </div>
        </form.Form>
      </form.AppForm>
    </GlassDialog>
  );
}
