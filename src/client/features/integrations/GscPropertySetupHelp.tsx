import { Btn, btnClass } from "@/client/components/optic";
import { Note } from "@/client/features/settings/optic/layout";
import { useLocale } from "@/client/lib/i18n";
import type { GooglePickerAccount } from "./GooglePropertyPicker";

export function GscPropertySetupHelp({
  accounts,
}: {
  accounts: GooglePickerAccount[];
}) {
  const { t } = useLocale();
  return (
    <Note>
      <h2 className="font-medium">
        {t("integrations.details.we_couldn_t_find_your_website")}
      </h2>
      <p className="break-words">
        {t("integrations.details.we_checked")}{" "}
        {accounts
          .map(
            (account) =>
              account.email ??
              t("integrations.details.google_account_value", {
                v1: account.accountId.slice(-6),
              }),
          )
          .join(", ")}
        .
      </p>
      <p>
        {t("integrations.details.add_your_site_to_whoever_manages")}
        {accounts.length === 1
          ? t("integrations.details.this_account")
          : t("integrations.details.one_of_these_accounts")}{" "}
        {t("integrations.details.access")}
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <a
          href="https://search.google.com/search-console"
          target="_blank"
          rel="noopener noreferrer"
          className="o-ws-link"
        >
          {t("integrations.details.open_search_console")}
        </a>
        <a
          href="https://openseo.so/blogs/google-search-console-setup"
          target="_blank"
          rel="noopener noreferrer"
          className="o-ws-link"
        >
          {t("integrations.details.setup_guide_no_arrow")}
        </a>
      </div>
    </Note>
  );
}

/**
 * With no website to choose, refreshing is the way forward, and switching
 * accounts the alternative. Viewers who can only manage accounts switch them
 * in the account list instead.
 */
export function GscSetupActions({
  busy,
  linking,
  manageAccountsUrl,
  canSwitchAccount,
  onRetry,
  onReconnect,
}: {
  busy: boolean;
  linking: boolean;
  /** Where the account is switched instead, behind Every App. */
  manageAccountsUrl: string | null;
  canSwitchAccount: boolean;
  onRetry: () => void;
  onReconnect: () => void;
}) {
  const { t } = useLocale();
  return (
    <>
      <Btn variant="primary" size="sm" onClick={onRetry} disabled={busy}>
        {t("integrations.details.refresh")}
      </Btn>
      {!canSwitchAccount ? null : manageAccountsUrl ? (
        <a
          href={manageAccountsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={btnClass("quiet", "sm")}
        >
          {t("integrations.details.use_different_account_arrow")}
        </a>
      ) : (
        <Btn
          variant="quiet"
          size="sm"
          onClick={onReconnect}
          disabled={busy}
          pending={linking}
        >
          {linking
            ? t("auth.onboarding.gsc.opening_google")
            : t("integrations.details.use_a_different_google_account")}
        </Btn>
      )}
    </>
  );
}

export function hasNoGscWebsites(
  accounts: GooglePickerAccount[],
  loading: boolean,
  error: boolean,
) {
  return (
    !loading &&
    !error &&
    accounts.length > 0 &&
    accounts.every(
      (account) =>
        !account.requiresReconnect &&
        !account.unavailable &&
        account.properties.length === 0,
    )
  );
}
