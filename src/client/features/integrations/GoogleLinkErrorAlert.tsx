import * as React from "react";
import { WarningIcon, XIcon } from "@phosphor-icons/react";
import { Btn } from "@/client/components/optic";
import { googleAuthErrorCopy } from "./googleAuthErrorCopy";
import { useLocale } from "@/client/lib/i18n";
import {
  clearGoogleLinkError,
  getGoogleLinkError,
  reportGoogleLinkErrorOnce,
} from "./googleLinkError";
import type { GoogleLinkProvider } from "@/shared/google-link";

const PROVIDER_LABEL_KEYS: Record<GoogleLinkProvider, string> = {
  gsc: "integrations.details.gsc_name",
  ga4: "integrations.details.ga4_name",
};

/**
 * Inline error shown on a connect surface after a failed Google link flow.
 * The OAuth callback sends failures back to the page that started the connect
 * (see googleOAuth.ts); googleLinkError.ts captures the params before the
 * router can redirect them away, and this renders the explanation next to the
 * Connect button that retries it. Persists until dismissed or the user
 * navigates.
 */
export function GoogleLinkErrorAlert({
  provider,
}: {
  provider: GoogleLinkProvider;
}) {
  const { t } = useLocale();
  const [error] = React.useState(() => getGoogleLinkError(provider));
  const [dismissed, setDismissed] = React.useState(false);

  React.useEffect(() => {
    if (error) reportGoogleLinkErrorOnce();
  }, [error]);

  if (!error || dismissed) return null;
  const copy = googleAuthErrorCopy(
    error.code,
    t(PROVIDER_LABEL_KEYS[provider]),
  );

  // A bad note, written out rather than `Note` so the dismiss stays in the
  // corner on a phone instead of wrapping under the text like a note action.
  return (
    <div className="o-ws-note o-ws-note-bad" role="alert">
      <WarningIcon aria-hidden />
      <div className="o-ws-note-text">
        <p className="font-medium">{copy.title}</p>
        <p>{copy.description}</p>
      </div>
      <Btn
        variant="quiet"
        size="sm"
        className="o-icon-btn -my-1 flex-none"
        aria-label={t("shell.dismiss")}
        onClick={() => {
          setDismissed(true);
          clearGoogleLinkError();
        }}
      >
        <XIcon aria-hidden />
      </Btn>
    </div>
  );
}
