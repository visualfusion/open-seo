import { useMutation } from "@tanstack/react-query";
import { useId } from "react";
import { toast } from "sonner";
import { Switch } from "@/client/components/optic";
import {
  updatePrivacyChoices,
  usePrivacyChoices,
} from "@/client/components/PrivacyChoices";
import { useSession } from "@/lib/auth-client";
import { setProductUpdatesOptIn } from "@/serverFunctions/product-updates";
import { useLocale } from "@/client/lib/i18n";
import { Row, Section } from "./optic/layout";

export function PrivacySettings() {
  const { t } = useLocale();
  const analyticsId = useId();
  const updatesId = useId();
  const choices = usePrivacyChoices();
  const { data: session, refetch } = useSession();
  const productUpdates = useMutation({
    mutationFn: (optIn: boolean) => setProductUpdatesOptIn({ data: { optIn } }),
    // The session is served from a signed cookie cache, so bypass it to pick
    // up the saved choice.
    onSuccess: () => refetch({ query: { disableCookieCache: true } }),
    onError: () => toast.error(t("settings.privacy_updates_error")),
  });
  // The choices wait on a region lookup: hold the section's place with a
  // ghost where each switch goes, so it doesn't push the page when it lands.
  const ghost = (
    <span
      className="o-ghost"
      style={{ width: 34, height: 20, borderRadius: 999 }}
      aria-hidden
    />
  );

  return (
    <Section title={t("settings.privacy_title")}>
      <Row
        label={t("settings.privacy_analytics")}
        htmlFor={choices ? analyticsId : undefined}
        description={t("settings.privacy_analytics_desc")}
      >
        {choices ? (
          <Switch
            id={analyticsId}
            checked={choices.analytics}
            onCheckedChange={(analytics) =>
              void updatePrivacyChoices({ ...choices, analytics }, true)
            }
          />
        ) : (
          ghost
        )}
      </Row>
      <Row
        label={t("settings.privacy_updates")}
        htmlFor={session ? updatesId : undefined}
        description={t("settings.privacy_updates_desc")}
      >
        {session ? (
          <Switch
            id={updatesId}
            checked={
              productUpdates.isPending
                ? productUpdates.variables
                : session.user.productUpdatesOptIn === true
            }
            disabled={productUpdates.isPending}
            onCheckedChange={(optIn) => productUpdates.mutate(optIn)}
          />
        ) : (
          ghost
        )}
      </Row>
    </Section>
  );
}
