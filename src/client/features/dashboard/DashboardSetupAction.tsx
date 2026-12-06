import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ONE_CLICK_INSTALLS } from "@/client/features/ai-mcp/agentInstalls";
import { getAgentSetupPrompt } from "@/client/features/ai-mcp/agentSetupPrompt";
import { AGENT_SETUP_DOCS_URL } from "@/client/features/ai-mcp/AgentSetupPanel";
import { CreateProjectModal } from "@/client/features/projects/CreateProjectModal";
import { InviteTeammateModal } from "@/client/features/team/InviteTeammateModal";
import { Collapsible } from "@base-ui/react/collapsible";
import { CaretRightIcon } from "@phosphor-icons/react";
import { organizationContextQueryOptions } from "@/client/features/team/organizationQueries";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { captureClientEvent } from "@/client/lib/posthog";
import { usesBetterAuthClient } from "@/lib/auth-mode";
import { hasOrgPermission } from "@/lib/org-permissions";
import { listMcpConnections } from "@/serverFunctions/mcp-connections";
import type { DashboardSetupStep } from "@/types/schemas/dashboard";
import { parseResearchTarget } from "@/shared/researchScope";
import { CopyButton } from "@/client/components/optic";

export function DashboardSetupAction({
  step,
  projectId,
  domain,
  onComplete,
}: {
  step: DashboardSetupStep;
  projectId: string;
  domain: string | null;
  onComplete: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const org = useQuery(organizationContextQueryOptions());
  const projectPrompt = t("dashboard.details.project_prompt");
  // Research steps open the page with the user's input already applied, so
  // the research runs on arrival and completes the step.
  if (step === "competitor")
    return (
      <StepInputForm
        description={t("dashboard.details.explore_a_competitor_s_topics_they")}
        label={t("dashboard.details.competitor_website")}
        placeholder={t("context.competitors.domain_placeholder")}
        submitLabel={t("dashboard.details.explore_competitor")}
        validate={validateDomain}
        onSubmit={(value) => {
          onComplete();
          void navigate({
            to: "/p/$projectId/domain",
            params: { projectId },
            search: { domain: parseDomain(value) },
          });
        }}
      />
    );
  if (step === "keywords")
    return (
      <StepInputForm
        description={t("dashboard.details.start_from_one_keyword_offer_you")}
        label={t("dashboard.details.seed_keyword")}
        placeholder={t("dashboard.details.e_g_running_shoes")}
        submitLabel={t("dashboard.onboarding.keywords_title")}
        validate={(value) =>
          value.trim()
            ? undefined
            : t("dashboard.details.enter_a_keyword_to_start_from")
        }
        onSubmit={(value) => {
          onComplete();
          void navigate({
            to: "/p/$projectId/keywords",
            params: { projectId },
            search: { q: value.trim() },
          });
        }}
      />
    );
  if (step === "audit")
    return (
      <StepInputForm
        description={t("dashboard.details.crawl_your_site_to_tags_and")}
        label={t("dashboard.details.site_url")}
        placeholder="https://example.com"
        defaultValue={domain ? `https://${domain}` : ""}
        submitLabel={t("dashboard.details.set_up_audit")}
        validate={validateDomain}
        onSubmit={(value) => {
          onComplete();
          void navigate({
            to: "/p/$projectId/audit",
            params: { projectId },
            search: { url: value.trim() },
          });
        }}
      />
    );
  if (step === "mcp")
    return (
      <div className="o-dash-action">
        <p>{t("ai.panel.description")}</p>
        <div className="o-dash-action-row">
          <CopyButton
            variant="primary"
            value={getAgentSetupPrompt(
              typeof window === "undefined"
                ? "https://app.openseo.so"
                : window.location.origin,
            )}
            label={t("ai.panel.copy_button")}
            successMessage={t("ai.panel.copy_success")}
            onCopy={() =>
              captureClientEvent("onboarding:setup_prompt_copy", {
                source: "dashboard",
              })
            }
          />
          <a
            className="o-btn o-btn-quiet o-sm"
            href={AGENT_SETUP_DOCS_URL}
            target="_blank"
            rel="noreferrer"
          >
            {t("ai.panel.manual_setup")}
          </a>
        </div>
      </div>
    );
  if (step === "skills") return <DashboardSkillsAction domain={domain} />;

  const canManage =
    org.data &&
    hasOrgPermission(
      org.data.role,
      step === "project" ? { project: ["create"] } : { invitation: ["create"] },
    );
  if (!canManage)
    return (
      <div className="o-dash-action">
        <p>
          {org.isPending
            ? t("dashboard.details.checking_workspace_permissions")
            : org.isError
              ? getStandardErrorMessage(org.error)
              : t("dashboard.details.ask_admin_step")}
        </p>
      </div>
    );
  if (step === "project")
    return (
      <div className="o-dash-action">
        <p>{t("dashboard.details.keep_each_website_s_in_its")}</p>
        <div className="o-dash-action-row">
          <button
            type="button"
            className="o-btn o-btn-primary o-sm"
            onClick={() => setShowModal(true)}
          >
            {t("dashboard.details.create_another_project")}
          </button>
        </div>
        <Collapsible.Root className="o-dash-disclose o-dash-boxed">
          <Collapsible.Trigger className="o-dash-disclose-t">
            <CaretRightIcon className="o-chev" aria-hidden />
            {t("dashboard.details.have_a_list_of_set_them")}
          </Collapsible.Trigger>
          <Collapsible.Panel className="o-dash-disclose-body">
            <p>
              <Link to="/ai" className="o-dash-inline-link">
                {t("dashboard.details.connect_your_agent")}
              </Link>
              {t("dashboard.details.then_paste_this_prompt_of_websites")}
            </p>
            <pre className="o-dash-prompt">{projectPrompt}</pre>
            <div className="o-dash-action-row">
              <CopyButton
                value={projectPrompt}
                label={t("dashboard.details.copy_project_prompt")}
                successMessage={t("dashboard.details.project_prompt_copied")}
              />
            </div>
          </Collapsible.Panel>
        </Collapsible.Root>
        {showModal && (
          <CreateProjectModal onClose={() => setShowModal(false)} />
        )}
      </div>
    );
  return (
    <div className="o-dash-action">
      <p>{t("dashboard.details.bring_a_teammate_into_projects_research")}</p>
      <div className="o-dash-action-row">
        <button
          type="button"
          className="o-btn o-btn-primary o-sm"
          onClick={() => setShowModal(true)}
        >
          {t("dashboard.onboarding.team_title")}
        </button>
      </div>
      {showModal && (
        <InviteTeammateModal
          onClose={() => setShowModal(false)}
          onInvited={() => {
            void queryClient.invalidateQueries({
              queryKey: ["organization-team"],
            });
            void queryClient.invalidateQueries({
              queryKey: ["dashboardActivation"],
            });
          }}
        />
      )}
    </div>
  );
}

function DashboardSkillsAction({ domain }: { domain: string | null }) {
  const { t } = useLocale();
  const connections = useQuery({
    queryKey: ["mcpConnections"],
    queryFn: () => listMcpConnections(),
    enabled: usesBetterAuthClient(),
  });
  const grants = connections.data ?? [];
  const chats = ONE_CLICK_INSTALLS.filter(({ agent }) =>
    grants.some((grant) => grant.webChat === agent),
  );
  const site = domain
    ? t("dashboard.details.skills_prompt_for_domain", { domain })
    : "";
  const prompt = t("dashboard.details.skills_prompt", { site });

  return (
    <div className="o-dash-action o-wide">
      <p>
        {t("dashboard.details.skills_action_intro")}{" "}
        {chats.length > 0
          ? t("dashboard.details.skills_action_open_chat")
          : t("dashboard.details.skills_action_paste_prompt")}
      </p>
      <pre className="o-dash-prompt">{prompt}</pre>
      <div className="o-dash-action-row">
        {chats.map(({ agent, name, newChatUrl, Icon }) => (
          <a
            key={agent}
            className={
              chats.length === 1
                ? "o-btn o-btn-primary o-sm"
                : "o-btn o-btn-secondary o-sm"
            }
            href={newChatUrl(prompt)}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              captureClientEvent("dashboard:skills_open_in_agent_click", {
                agent,
              })
            }
          >
            <Icon aria-hidden />
            {t("dashboard.details.open_in")} {name}
          </a>
        ))}
        <CopyButton
          value={prompt}
          label={t("settings.indexnow.agent_copy_label")}
          successMessage={t("settings.indexnow.agent_copy_success")}
          variant={chats.length === 0 ? "primary" : "secondary"}
          onCopy={() => captureClientEvent("dashboard:skills_prompt_copy")}
        />
        <Link
          to="/ai"
          search={{ tab: "skills" }}
          className="o-btn o-btn-quiet o-sm"
        >
          {t("dashboard.details.browse_skills")}
        </Link>
      </div>
    </div>
  );
}

function validateDomain(value: string) {
  const parsed = parseResearchTarget(value);
  return parsed.ok ? undefined : parsed.message;
}

function parseDomain(value: string) {
  const parsed = parseResearchTarget(value);
  return parsed.ok ? parsed.target.hostname : value.trim();
}

function StepInputForm({
  description,
  label,
  placeholder,
  defaultValue = "",
  submitLabel,
  validate,
  onSubmit,
}: {
  description: string;
  label: string;
  placeholder: string;
  defaultValue?: string;
  submitLabel: string;
  validate: (value: string) => string | undefined;
  onSubmit: (value: string) => void;
}) {
  const form = useForm({
    defaultValues: { value: defaultValue },
    onSubmit: ({ value }) => onSubmit(value.value),
  });
  const id = `step-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <form
      className="o-dash-action"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <p>{description}</p>
      <form.Field
        name="value"
        validators={{
          // Stay quiet while the user is still typing; validate on submit, and
          // keep validating live after the first attempt.
          onChange: ({ value, fieldApi }) =>
            fieldApi.form.state.submissionAttempts > 0
              ? validate(value)
              : undefined,
        }}
      >
        {(field) => {
          const error = field.state.meta.errors.join(", ");
          return (
            <div className="o-dash-form">
              <label htmlFor={id} className="o-dash-label">
                {label}
              </label>
              <div className="o-dash-form-row">
                <div className="o-dash-form-field">
                  <span
                    className="o-field o-dash-input"
                    data-invalid={error ? "" : undefined}
                  >
                    <input
                      id={id}
                      type="text"
                      maxLength={255}
                      autoComplete="off"
                      placeholder={placeholder}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${id}-error` : undefined}
                    />
                  </span>
                  {error ? (
                    <p className="o-dash-field-error" id={`${id}-error`}>
                      {error}
                    </p>
                  ) : null}
                </div>
                <form.Subscribe selector={(state) => state.canSubmit}>
                  {(canSubmit) => (
                    <button
                      type="submit"
                      className="o-btn o-btn-primary"
                      disabled={!canSubmit}
                    >
                      {submitLabel}
                    </button>
                  )}
                </form.Subscribe>
              </div>
            </div>
          );
        }}
      </form.Field>
    </form>
  );
}
