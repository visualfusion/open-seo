import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { everyAppAccountQueryOptions } from "@/client/features/every-app/everyAppAccountQueries";
import { z } from "zod";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { getClientAuthMode } from "@/lib/auth-mode";
import { captureClientEvent } from "@/client/lib/posthog";
import {
  agentUpdatePrompt,
  getAgentSetupPrompt,
} from "@/client/features/ai-mcp/agentSetupPrompt";
import { AgentList } from "@/client/features/ai-mcp/AgentList";
import { CopyButton } from "@/client/components/optic";
import {
  NavSeg,
  navLinkActive,
  Note,
  Row,
  Section,
  WorkspacePage,
} from "@/client/features/settings/optic/layout";
import { pageHead } from "@/client/lib/pageHead";
import { getTranslation, useLocale } from "@/client/lib/i18n";

const DOCS_URL = "https://openseo.so/docs/agent-setup";

const COACH_DOCS_URL = "https://openseo.so/docs/skills/seo-coach";
const SKILL_NAMES = [
  "seo-coach",
  "seo-project-setup",
  "seo-audit",
  "ai-visibility-audit",
  "ai-prompt-research",
  "keyword-research",
  "keyword-clustering",
  "competitive-landscape",
  "competitor-analysis",
  "link-prospecting",
  "local-seo",
  "seo-report",
] as const;

const aiSearchSchema = z.object({
  // Active tab. Omitted for the default "setup" tab.
  tab: z.enum(["skills"]).optional().catch(undefined),
});

export const Route = createFileRoute("/_app/ai")({
  head: () => pageHead(getTranslation("ai.title")),
  validateSearch: aiSearchSchema,
  component: AiPage,
});

const everyApp = getClientAuthMode() === "everyapp";

function AiPage() {
  const { t } = useLocale();
  const { tab = "setup" } = Route.useSearch();

  return (
    <WorkspacePage
      title={t("ai.title")}
      description={t("ai.description")}
      nav={
        <NavSeg label={t("ui.details.agent_setup_sections")}>
          <Link
            to="/ai"
            search={{}}
            replace
            activeOptions={{ exact: true, includeSearch: true }}
            activeProps={navLinkActive}
          >
            {t("ai.tabs.setup")}
          </Link>
          <Link
            to="/ai"
            search={{ tab: "skills" }}
            replace
            activeOptions={{ exact: true, includeSearch: true }}
            activeProps={navLinkActive}
          >
            {t("ai.tabs.skills")}
          </Link>
        </NavSeg>
      }
    >
      {tab === "skills" ? (
        <SkillsList />
      ) : everyApp ? (
        <EveryAppAgentSetup />
      ) : (
        <AgentSetup />
      )}
    </WorkspacePage>
  );
}

function CoachTip() {
  const { t } = useLocale();
  return (
    <p className="o-ws-foot-note">
      {t("ai.setup.coach_hint_prefix")}
      <a
        href={COACH_DOCS_URL}
        target="_blank"
        rel="noreferrer"
        className="o-ws-link"
      >
        {t("ai.setup.coach_hint_link")}
      </a>
      {t("ai.setup.coach_hint_suffix")}
    </p>
  );
}

function AgentSetup() {
  const { t } = useLocale();
  const origin = window.location.origin;
  const mcpUrl = `${origin}/mcp`;
  const prompt = getAgentSetupPrompt(origin);
  return (
    <>
      <Section
        title={t("ui.details.connect_your_agent")}
        description={t("ai.setup.description")}
        footer={<CoachTip />}
      >
        <div className="o-ws-agent-setup">
          <AgentList />
          <div className="o-ws-agent-actions">
            <CopyButton
              variant="primary"
              size="lg"
              value={prompt}
              label={t("ai.setup.copy_button")}
              successMessage={t("ai.setup.copy_success")}
              onCopy={() => captureClientEvent("mcp:setup_prompt_copy")}
            />
            <a
              href={`${DOCS_URL}#set-up-your-agent`}
              target="_blank"
              rel="noreferrer"
              className="o-btn o-btn-quiet"
            >
              {t("ai.setup.instructions")}
              <ArrowUpRightIcon aria-hidden />
            </a>
          </div>
        </div>
      </Section>

      <Section
        title={t("ai.update.title")}
        description={t("ai.update.description")}
      >
        <div className="o-ws-agent-actions o-ws-agent-update">
          <CopyButton
            size="md"
            value={agentUpdatePrompt}
            label={t("ai.update.copy_button")}
            successMessage={t("ai.update.copy_success")}
            onCopy={() => captureClientEvent("mcp:update_prompt_copy")}
          />
          <a
            href={`${DOCS_URL}#update-your-skills`}
            target="_blank"
            rel="noreferrer"
            className="o-btn o-btn-quiet"
          >
            {t("ai.update.instructions")}
            <ArrowUpRightIcon aria-hidden />
          </a>
        </div>
      </Section>

      <Section title={t("ui.details.connection_details")}>
        <Row label={t("ui.details.mcp_server_url")}>
          <div className="o-ws-url">
            <code>{mcpUrl}</code>
            <CopyButton
              value={mcpUrl}
              successMessage={t("ai.mcp_url_copied")}
              label={t("ui.details.copy_mcp_url")}
              variant="quiet"
              iconOnly
              onCopy={() => captureClientEvent("mcp:setup_url_copy")}
            />
          </div>
        </Row>
        {getClientAuthMode() === "cloudflare_access" ? (
          <div className="o-ws-row-note">
            <Note>
              {t("ai.cloudflare_alert")}{" "}
              <a
                href="https://github.com/every-app/open-seo/blob/main/docs/SELF_HOSTING_CLOUDFLARE_OPERATIONS.md#through-cloudflare-access"
                target="_blank"
                rel="noreferrer"
              >
                {t("ai.cloudflare_guide")}
              </a>
            </Note>
          </div>
        ) : null}
      </Section>
    </>
  );
}

function SkillsList() {
  const { t } = useLocale();
  return (
    <Section
      title={t("ai.tabs.skills")}
      count={SKILL_NAMES.length}
      description={
        <>
          {everyApp ? (
            <>
              {t("ui.details.install_them_with")}{" "}
              <code>npx skills add every-app/open-seo</code>.
            </>
          ) : (
            t("ui.details.the_setup_prompt_installs_these")
          )}{" "}
          {t("ai.details.run_one_by_name_full_report")}
        </>
      }
      flush
    >
      <ul className="o-ws-skills">
        {SKILL_NAMES.map((name) => (
          <li key={name}>
            <a
              href={`https://openseo.so/docs/skills/${name}`}
              target="_blank"
              rel="noreferrer"
            >
              <code>/{name}</code>
              <span>{t(`ai.skills.${name}`)}</span>
              <ArrowUpRightIcon aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

const EVERY_APP_SKILLS_COMMAND = "npx skills add every-app/open-seo";

/**
 * Behind Every App the agent connects to the gateway's MCP address, which
 * covers every app on it; OpenSEO serves no MCP of its own here. The skills
 * install on their own.
 */
function EveryAppAgentSetup() {
  const { t } = useLocale();
  const gatewayUrl = useQuery(everyAppAccountQueryOptions()).data?.gatewayUrl;
  return (
    <>
      <Section
        title={t("ai.details.connect_your_agent_to_every_app")}
        description={t("ai.details.every_app_has_one_and_it")}
      >
        {gatewayUrl ? (
          <Row label={t("ui.details.mcp_server_url")}>
            <div className="o-ws-url">
              <code>{gatewayUrl}/mcp</code>
              <CopyButton
                value={`${gatewayUrl}/mcp`}
                successMessage={t("ai.mcp_url_copied")}
                label={t("ui.details.copy_mcp_url")}
                variant="quiet"
                iconOnly
              />
            </div>
          </Row>
        ) : null}
      </Section>

      <Section
        title={t("ai.details.install_the_seo_skills")}
        description={t("ai.details.run_this_in_a_s_skills")}
        footer={<CoachTip />}
      >
        <Row label={t("ui.details.command")}>
          <div className="o-ws-url">
            <code>{EVERY_APP_SKILLS_COMMAND}</code>
            <CopyButton
              value={EVERY_APP_SKILLS_COMMAND}
              successMessage={t("sam.help.command_copied")}
              label={t("sam.help.copy_command")}
              variant="quiet"
              iconOnly
            />
          </div>
        </Row>
      </Section>
    </>
  );
}
