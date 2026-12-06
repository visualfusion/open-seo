import { useState } from "react";
import { CaretDownIcon, PlusIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { Btn, btnClass } from "@/client/components/optic";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { GSC_SELF_HOSTED_SETUP_DOCS_URL } from "@/shared/gsc";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import type { GooglePickerAccount } from "./GooglePropertyPicker";

type AccountsProps = {
  accounts: GooglePickerAccount[];
  provider: "gsc" | "ga4";
  loading: boolean;
  linking: boolean;
  saving: boolean;
  /** Where the account is switched or removed instead, behind Every App. */
  manageAccountsUrl: string | null;
  onReconnect: () => void;
  onRetry: () => void;
  onRemove: (account: GooglePickerAccount) => void;
};

export function accountLabel(account: GooglePickerAccount) {
  return (
    account.email ??
    getTranslation("integrations.details.google_account_value", undefined, {
      v1: account.accountId.slice(-6),
    })
  );
}

export function accountStatus(
  account: GooglePickerAccount,
  provider: "gsc" | "ga4",
) {
  if (account.requiresReconnect)
    return getTranslation("integrations.details.status_connection_expired");
  if (account.unavailable) {
    return account.apiDisabled
      ? getTranslation("integrations.details.status_gsc_api_disabled")
      : getTranslation("integrations.details.status_could_not_load");
  }
  if (account.properties.length === 0) {
    return provider === "gsc"
      ? getTranslation("integrations.details.status_no_websites")
      : getTranslation("integrations.details.status_no_properties");
  }
  return null;
}

function needsAttention(account: GooglePickerAccount) {
  return account.requiresReconnect || Boolean(account.unavailable);
}

/**
 * The Google accounts under the property field. People rarely manage them,
 * so the list sits behind a one-line popover trigger. Accounts that need a
 * reconnect or retry stay in view, since they explain missing properties.
 * `inline` shows the whole list, for viewers who can only manage accounts.
 */
export function GoogleAccounts({
  inline,
  ...props
}: AccountsProps & { inline: boolean }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  if (inline) return <AccountList {...props} />;
  if (props.accounts.length === 0) return <AddAccountButton {...props} />;
  return (
    <div className="space-y-1">
      {props.loading
        ? null
        : props.accounts
            .filter(needsAttention)
            .map((account) => (
              <AccountRow
                key={account.accountId}
                {...props}
                account={account}
                onRemove={undefined}
              />
            ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              className={cn(btnClass("quiet", "sm"), "-ml-2.5 max-w-full")}
            />
          }
        >
          <span className="truncate">
            {props.accounts.length === 1
              ? accountLabel(props.accounts[0])
              : t("integrations.details.google_accounts_count", {
                  count: props.accounts.length,
                })}
          </span>
          <CaretDownIcon className="size-3.5 shrink-0" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80">
          <PopoverHeader>
            <PopoverTitle>
              {t("integrations.details.google_accounts")}
            </PopoverTitle>
            <PopoverDescription>
              {t("integrations.details.properties_come_from_these_accounts")}
            </PopoverDescription>
          </PopoverHeader>
          <AccountList
            {...props}
            onRemove={(account) => {
              setOpen(false);
              props.onRemove(account);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function AccountList(props: AccountsProps) {
  return (
    <div className="space-y-1">
      {props.accounts.map((account) => (
        <AccountRow
          key={account.accountId}
          {...props}
          account={account}
          onRemove={
            props.manageAccountsUrl ? undefined : () => props.onRemove(account)
          }
        />
      ))}
      <AddAccountButton {...props} />
    </div>
  );
}

function AddAccountButton({
  linking,
  saving,
  manageAccountsUrl,
  onReconnect,
}: Pick<
  AccountsProps,
  "linking" | "saving" | "manageAccountsUrl" | "onReconnect"
>) {
  const { t } = useLocale();
  if (manageAccountsUrl) {
    return (
      <div>
        <a
          href={manageAccountsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(btnClass("quiet", "sm"), "-ml-2.5")}
        >
          {t("integrations.details.change_google_account_arrow")}
        </a>
      </div>
    );
  }
  return (
    <div>
      <Btn
        variant="quiet"
        size="sm"
        className="-ml-2.5"
        onClick={onReconnect}
        disabled={saving || linking}
        pending={linking}
        icon={<PlusIcon aria-hidden />}
      >
        {linking
          ? t("auth.onboarding.gsc.opening_google")
          : t("integrations.details.add_google_account")}
      </Btn>
    </div>
  );
}

function AccountRow({
  account,
  provider,
  loading,
  linking,
  saving,
  onReconnect,
  onRetry,
  onRemove,
}: Omit<AccountsProps, "accounts" | "onRemove"> & {
  account: GooglePickerAccount;
  onRemove?: () => void;
}) {
  const { t } = useLocale();
  const label = accountLabel(account);
  const status = loading ? null : accountStatus(account, provider);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
      <span className="min-w-0 break-all">
        {label}
        {status ? (
          <span className="text-muted-foreground"> · {status}</span>
        ) : null}
        {account.apiDisabled ? (
          <>
            {" "}
            <a
              href={`${GSC_SELF_HOSTED_SETUP_DOCS_URL}#troubleshooting`}
              target="_blank"
              rel="noopener noreferrer"
              className="o-ws-link"
            >
              {t("integrations.details.how_to_enable_it")}
            </a>
          </>
        ) : null}
      </span>
      <span className="flex shrink-0 items-center">
        {account.requiresReconnect ? (
          <Btn
            variant="quiet"
            size="sm"
            onClick={onReconnect}
            aria-label={t("integrations.details.reconnect_value", {
              v1: label,
            })}
            disabled={linking}
            aria-busy={linking}
          >
            {linking
              ? t("auth.onboarding.gsc.opening_google")
              : t("integrations.details.reconnect_btn")}
          </Btn>
        ) : account.unavailable ? (
          <Btn
            variant="quiet"
            size="sm"
            onClick={onRetry}
            aria-label={t("integrations.details.retry_value", { v1: label })}
          >
            {t("ui.error_boundary.try_again")}
          </Btn>
        ) : null}
        {onRemove ? (
          <Btn
            variant="quiet"
            size="sm"
            disabled={saving}
            onClick={onRemove}
            aria-label={t("integrations.details.remove_value", { v1: label })}
          >
            {t("integrations.details.remove_btn")}
          </Btn>
        ) : null}
      </span>
    </div>
  );
}
