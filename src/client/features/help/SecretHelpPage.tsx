import type { ReactNode } from "react";
import { CopyButton } from "@/client/components/optic";
import {
  Section,
  WorkspacePage,
} from "@/client/features/settings/optic/layout";
import { useLocale } from "@/client/lib/i18n";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";

export const helpLinkClassName = "o-ws-link";

/** A terminal command with a copy button on its centre line. */
export function CommandBlock({ command }: { command: string }) {
  const { t } = useLocale();
  return (
    <div className="o-ws-cmd">
      <pre>
        <code>{command}</code>
      </pre>
      <CopyButton
        value={command}
        successMessage={t("sam.help.command_copied")}
        label={t("sam.help.copy_command")}
        variant="quiet"
        iconOnly
      />
    </div>
  );
}

/**
 * Instructions for setting one secret: the self-hosting steps, or on Every
 * App the steps for the gateway, which holds the key for every app.
 */
export function SecretHelpPage({
  title,
  intro,
  everyAppIntro,
  secretName,
  steps,
  everyAppSteps,
  dashboardPasteStep,
  terminalPromptHint,
}: {
  title: string;
  intro: ReactNode;
  /** The intro on Every App, where the gateway holds the key. */
  everyAppIntro: ReactNode;
  secretName: string;
  /** The `<li>` items of the "Steps" card. */
  steps: ReactNode;
  /** The `<li>` items of the "Steps" card on Every App. */
  everyAppSteps: ReactNode;
  dashboardPasteStep: ReactNode;
  terminalPromptHint: ReactNode;
}) {
  const { t } = useLocale();
  const everyApp = isEveryAppClientAuthMode();
  return (
    <WorkspacePage title={title} description={everyApp ? everyAppIntro : intro}>
      <Section
        title={t("ui.details.get_the_key")}
        description={everyApp ? t("sam.help.not_admin_hint") : undefined}
      >
        <ol className="o-ws-steps o-ws-help-steps">
          {everyApp ? everyAppSteps : steps}
        </ol>
      </Section>

      {everyApp ? null : (
        <Section title={t("ui.details.add_it_to_cloudflare_workers")}>
          <ol className="o-ws-steps o-ws-help-steps">
            <li>
              {t("sam.help.cf_step1_prefix")}
              <code>Compute</code>
              {t("sam.help.cf_step1_mid")}
              <code>Workers &amp; Pages</code>
              {t("sam.help.cf_step1_suffix")}
            </li>
            <li>
              {t("sam.help.cf_step2_prefix")}
              <code>Settings</code>
              {t("sam.help.cf_step2_suffix")}
            </li>
            <li>
              {t("sam.help.cf_step3_prefix")}
              <code>Variables &amp; Secrets</code>
              {t("sam.help.cf_step3_mid")}
              <code>{secretName}</code>
              {t("sam.help.cf_step3_suffix")}
            </li>
            <li>{dashboardPasteStep}</li>
          </ol>
          <div className="o-ws-help-alt">
            <p>{t("ui.details.or_set_secret_from_terminal")}</p>
            <CommandBlock command={`npx wrangler secret put ${secretName}`} />
            <p className="o-ws-faint">{terminalPromptHint}</p>
          </div>
        </Section>
      )}
    </WorkspacePage>
  );
}
