import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmAction } from "@/client/components/optic";
import { getErrorCode } from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import { useLocale } from "@/client/lib/i18n";
import { transferOwnership } from "@/serverFunctions/organization";

// NOT_FOUND: the member left. FORBIDDEN: the caller is no longer the owner
// (another tab). CONFLICT: a row changed mid-transfer.
function isTeamChangedError(error: Error) {
  const code = getErrorCode(error);
  return code === "CONFLICT" || code === "NOT_FOUND" || code === "FORBIDDEN";
}

export function TransferOwnershipModal({
  member,
  onClose,
  onTransferred,
}: {
  member: { id: string; user: { name?: string | null; email: string } };
  onClose: () => void;
  onTransferred: () => void;
}) {
  const { t } = useLocale();
  const displayName = member.user.name || member.user.email;

  const transferMutation = useMutation({
    mutationFn: () => transferOwnership({ data: { memberId: member.id } }),
    onSuccess: () => {
      captureClientEvent("team:ownership_transfer");
      toast.success(t("team.transfer_modal.success", { name: displayName }));
      onTransferred();
      onClose();
    },
    onError: (error: Error) => {
      const teamChanged = isTeamChangedError(error);
      toast.error(
        teamChanged
          ? t("team.transfer_modal.error_team_changed")
          : t("team.transfer_modal.error_generic"),
      );
      // Refresh either way so the list and the caller's role are current.
      onTransferred();
      // The confirmation is stale once the team changed: close it so the
      // refreshed list shows who is still there. Other errors keep it open
      // for a retry.
      if (teamChanged) onClose();
    },
  });

  return (
    <ConfirmAction
      tone="default"
      title={t("team.transfer_modal.title")}
      confirmLabel={t("team.transfer_modal.submit")}
      pending={transferMutation.isPending}
      onClose={onClose}
      onConfirm={() => transferMutation.mutate()}
    >
      <p>{t("team.transfer_modal.description_1", { name: displayName })}</p>
      <p>{t("team.transfer_modal.description_2")}</p>
    </ConfirmAction>
  );
}
