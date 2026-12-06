import { Btn } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";

export function GoogleConnectedState({
  property,
  detail,
  email,
  onChange,
  onDisconnect,
  disconnecting,
  canManage,
  canManageAccounts,
  disabled,
}: {
  property: string;
  detail?: string | null;
  email?: string | null;
  onChange: () => void;
  onDisconnect: () => void;
  disconnecting: boolean;
  canManage: boolean;
  canManageAccounts: boolean;
  disabled: boolean;
}) {
  const { t } = useLocale();
  return (
    <>
      <div className="o-ws-gcard-prop">
        <p className="o-ws-gcard-prop-name">{property || detail}</p>
        {detail || email ? (
          <p className="o-ws-gcard-prop-meta">
            {detail ? (
              <span>ID {detail.replace(/^properties\//, "")}</span>
            ) : null}
            {email ? <span>{email}</span> : null}
          </p>
        ) : null}
      </div>
      {canManage || canManageAccounts ? (
        <fieldset
          disabled={disconnecting || disabled}
          className="o-ws-gcard-actions"
        >
          {canManage ? (
            <Btn
              variant="quiet"
              size="sm"
              className="o-ws-quiet-danger"
              pending={disconnecting}
              onClick={onDisconnect}
            >
              {t("integrations.details.disconnect_project_action")}
            </Btn>
          ) : null}
          <Btn size="sm" onClick={onChange}>
            {canManage
              ? t("integrations.details.change_property_or_account")
              : t("integrations.details.manage_google_accounts")}
          </Btn>
        </fieldset>
      ) : null}
    </>
  );
}
