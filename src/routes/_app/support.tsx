import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowUpRightIcon,
  GithubLogoIcon,
  EnvelopeSimpleIcon,
  ChatsIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { CopyButton, Panel } from "@/client/components/optic";
import { WorkspacePage } from "@/client/features/settings/optic/layout";
import { SUPPORT_EMAIL } from "@/client/lib/support";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import { pageHead } from "@/client/lib/pageHead";

const DISCORD_URL = "https://discord.gg/c9uGs3cFXr";
const GITHUB_URL = "https://github.com/every-app/open-seo";

export const Route = createFileRoute("/_app/support")({
  head: () => pageHead(getTranslation("sam.support.eyebrow")),
  component: SupportPage,
});

function SupportPage() {
  const { t } = useLocale();
  return (
    <WorkspacePage
      title={t("sam.support.eyebrow")}
      description={t("ui.details.support_description")}
    >
      <div className="o-ws-channels">
        <Channel
          icon={<EnvelopeSimpleIcon aria-hidden />}
          title={t("sam.support.email_title")}
          description={t("sam.support.email_desc")}
          action={
            <CopyButton
              value={SUPPORT_EMAIL}
              label={SUPPORT_EMAIL}
              successMessage={t("sam.support.email_copied")}
              size="md"
            />
          }
        />
        <Channel
          icon={<ChatsIcon aria-hidden />}
          title={t("sam.support.discord_title")}
          description={t("sam.support.discord_desc")}
          href={DISCORD_URL}
          cta={t("sam.support.discord_cta")}
        />
        <Channel
          icon={<GithubLogoIcon aria-hidden />}
          title={t("sam.support.github_title")}
          description={t("sam.support.github_desc")}
          href={`${GITHUB_URL}/issues`}
          cta={t("sam.support.github_cta")}
        />
      </div>
    </WorkspacePage>
  );
}

/** One way to reach us: what it's for, then the one action. */
function Channel({
  icon,
  title,
  description,
  action,
  href,
  cta,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  href?: string;
  cta?: string;
}) {
  return (
    <Panel className="o-ws-channel" as="article">
      <span className="o-ws-channel-ic">{icon}</span>
      <h2 className="o-panel-title">{title}</h2>
      <p>{description}</p>
      <div className="o-ws-channel-act">
        {href ? (
          <a
            className="o-btn o-btn-secondary"
            href={href}
            target="_blank"
            rel="noreferrer"
          >
            {cta}
            <ArrowUpRightIcon aria-hidden />
          </a>
        ) : (
          action
        )}
      </div>
    </Panel>
  );
}
