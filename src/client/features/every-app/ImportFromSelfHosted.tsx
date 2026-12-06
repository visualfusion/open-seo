import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Step } from "@/client/features/every-app/Step";
import { Btn, CopyButton, GlassDialog } from "@/client/components/optic";
import { Note, Row } from "@/client/features/settings/optic/layout";
import { organizationContextQueryOptions } from "@/client/features/team/organizationQueries";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { hasOrgPermission } from "@/lib/org-permissions";
import { createEveryAppTransferCode } from "@/serverFunctions/everyAppTransfer";
import { version } from "../../../../package.json";

/**
 * The Import from self-hosted OpenSEO row in Settings → Every App, for owners
 * and admins: the transfer code a self-hosted OpenSEO pastes into its Move to
 * Every App dialog.
 */
export function ImportFromSelfHosted() {
  const { t } = useLocale();
  const { data: organization } = useQuery(organizationContextQueryOptions());
  const [open, setOpen] = useState(false);
  if (
    !organization ||
    !hasOrgPermission(organization.role, { organization: ["update"] })
  ) {
    return null;
  }
  return (
    <Row
      label={t("ui.details.import_from_self_hosted")}
      description={t("ui.details.import_from_self_hosted_desc")}
    >
      <Btn size="sm" onClick={() => setOpen(true)}>
        {t("ui.details.import_btn")}
      </Btn>
      {open ? <ImportDialog onClose={() => setOpen(false)} /> : null}
    </Row>
  );
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  const createCode = useMutation({
    mutationFn: () => createEveryAppTransferCode(),
  });
  const code = createCode.data?.code;
  // The server makes no code while another move is still sending.
  const moveRunning = createCode.data === null;
  return (
    <GlassDialog
      title={t("ui.details.import_from_self_hosted")}
      description={t("ui.details.import_dialog_desc")}
      onClose={onClose}
    >
      <ol className="o-ws-steps">
        <Step
          title={t("ui.details.update_self_hosted_to_version", { v1: version })}
        />
        <Step title={t("ui.details.create_transfer_code")} done={Boolean(code)}>
          {code ? (
            <>
              <div className="o-ws-cmd">
                <pre data-ph-mask>
                  <code>{code}</code>
                </pre>
                <CopyButton
                  value={code}
                  successMessage={t("ui.details.transfer_code_copied")}
                  label={t("ui.details.copy_transfer_code")}
                  variant="quiet"
                  iconOnly
                />
              </div>
              <p>{t("ui.details.works_once_24_hours")}</p>
            </>
          ) : (
            <Btn
              size="sm"
              className="o-ws-fit"
              pending={createCode.isPending}
              onClick={() => createCode.mutate()}
            >
              {t("ui.details.create_code")}
            </Btn>
          )}
          {moveRunning ? (
            <Note tone="bad">{t("ui.details.move_already_running")}</Note>
          ) : null}
          {createCode.isError ? (
            <Note tone="bad">{getStandardErrorMessage(createCode.error)}</Note>
          ) : null}
        </Step>
        <Step title={t("ui.details.paste_it_in_self_hosted")}>
          <p>{t("ui.details.import_paste_path")}</p>
        </Step>
      </ol>
      <div className="o-dialog-actions">
        <Btn variant={code ? "primary" : "quiet"} onClick={onClose}>
          {code ? t("ui.details.done") : t("common.cancel")}
        </Btn>
      </div>
    </GlassDialog>
  );
}
