import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { signOutAndRedirect, useSession } from "@/lib/auth-client";
import {
  getAccountDeletionStatus,
  requestAccountDeletion,
} from "@/serverFunctions/account-deletion";
import { formatDeletionDate } from "@/shared/account-deletion";
import { useLocale } from "@/client/lib/i18n";
import { Btn, ConfirmAction, GlassDialog } from "@/client/components/optic";
import { Note, Row, Section } from "./optic/layout";

type Status = Awaited<ReturnType<typeof getAccountDeletionStatus>>;

function blockerText(
  blocker: Status["blockers"][number],
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  const others =
    blocker.otherMemberCount === 1
      ? t("settings.details.other_member_one")
      : t("settings.details.other_member_many", {
          count: blocker.otherMemberCount,
        });
  return t("settings.details.blocker_text", {
    org: blocker.organizationName,
    others,
  });
}

function billingText(
  charge: Status["billingToStop"][number],
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  const stops = [
    charge.renewingPlan ? t("settings.details.cancel_paid_plan") : null,
    charge.autoReload ? t("settings.details.turn_off_auto_reload") : null,
  ]
    .filter(Boolean)
    .join(t("settings.details.and_joiner"));
  return t("settings.details.billing_text", {
    org: charge.organizationName,
    stops,
  });
}

function deletionErrorMessage(
  error: unknown,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  switch (getErrorCode(error)) {
    case "FORBIDDEN":
      return t("settings.details.del_err_forbidden");
    case "VALIDATION_ERROR":
      return t("settings.details.del_err_validation");
    case "CONFLICT":
      return t("settings.details.del_err_conflict");
    default:
      return getStandardErrorMessage(error);
  }
}

export function DeleteAccountSettings() {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const statusQuery = useQuery({
    queryKey: ["accountDeletionStatus"],
    queryFn: () => getAccountDeletionStatus(),
    // The fresh sign-in window runs out while the page sits open.
    staleTime: 0,
  });
  const status = statusQuery.data;

  const delay = status
    ? t("settings.details.del_delay_days", { days: status.deletionDelayDays })
    : t("settings.details.del_delay_two_weeks");

  return (
    <Section title={t("settings.details.del_section_title")}>
      <Row
        label={t("settings.details.del_row_label")}
        description={t("settings.details.del_row_desc", { delay })}
      >
        <Btn
          variant="danger"
          size="sm"
          disabled={!status}
          onClick={() => setOpen(true)}
        >
          {t("settings.details.del_section_title")}
        </Btn>
      </Row>

      {open && status ? (
        status.blockers.length > 0 ? (
          <BlockedDialog status={status} onClose={() => setOpen(false)} />
        ) : !status.signedInRecently ? (
          <ConfirmAction
            tone="default"
            title={t("settings.details.del_reauth_title")}
            confirmLabel={t("common.sign_out")}
            onClose={() => setOpen(false)}
            onConfirm={() => signOutAndRedirect()}
          >
            {t("settings.details.del_reauth_desc")}
          </ConfirmAction>
        ) : (
          <DeleteAccountDialog status={status} onClose={() => setOpen(false)} />
        )
      ) : null}
    </Section>
  );
}

function BlockedDialog({
  status,
  onClose,
}: {
  status: Status;
  onClose: () => void;
}) {
  const { t } = useLocale();
  return (
    <GlassDialog
      title={t("settings.details.del_blocked_title")}
      onClose={onClose}
      description={
        <ul>
          {status.blockers.map((blocker) => (
            <li key={blocker.organizationName}>{blockerText(blocker, t)}</li>
          ))}
        </ul>
      }
    >
      <div className="o-dialog-actions">
        <Btn onClick={onClose}>{t("common.close")}</Btn>
      </div>
    </GlassDialog>
  );
}

function DeleteAccountDialog({
  status,
  onClose,
}: {
  status: Status;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const email = session?.user.email ?? "";

  const mutation = useMutation({
    mutationFn: (confirmEmail: string) =>
      requestAccountDeletion({ data: { confirmEmail } }),
    onSuccess: ({ deleteAfter }) => {
      toast.success(
        t("settings.details.del_scheduled_toast", {
          date: formatDeletionDate(deleteAfter),
        }),
      );
      signOutAndRedirect();
    },
    onError: (error) => {
      toast.error(deletionErrorMessage(error, t));
      // A blocker or an expired sign-in found by the server: reopening the
      // dialog shows the explanation.
      void queryClient.invalidateQueries({
        queryKey: ["accountDeletionStatus"],
      });
      onClose();
    },
  });

  return (
    <ConfirmAction
      title={t("settings.details.del_confirm_title")}
      confirmLabel={t("settings.details.del_section_title")}
      pending={mutation.isPending}
      typeToConfirm={email}
      typeLabel={t("settings.details.del_type_label")}
      onClose={onClose}
      onConfirm={(typed) => mutation.mutate(typed)}
      extra={
        status.billingToStop.length > 0 ? (
          <Note tone="warn">
            <p>
              <b>{t("settings.details.del_billing_note_title")}</b>
            </p>
            <ul className="o-ws-bullets">
              {status.billingToStop.map((charge) => (
                <li key={charge.organizationName}>{billingText(charge, t)}</li>
              ))}
            </ul>
            <p>{t("settings.details.del_billing_note_foot")}</p>
          </Note>
        ) : null
      }
    >
      {t("settings.details.del_confirm_desc")}
    </ConfirmAction>
  );
}
