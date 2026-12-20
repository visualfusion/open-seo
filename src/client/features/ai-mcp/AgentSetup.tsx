import { useEffect, useEffectEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react";
import { AgentSetupPanel } from "./AgentSetupPanel";
import { ONE_CLICK_INSTALLS } from "./agentInstalls";
import { getAgentSetupPrompt } from "./agentSetupPrompt";
import { getAgentStarterPrompt } from "./agentStarterPrompt";
import { useLocale } from "@/client/lib/i18n";
import { WizardFooter } from "@/client/features/onboarding/WizardFooter";
import { Btn, btnClass, CopyButton } from "@/client/components/optic";
import { captureClientEvent } from "@/client/lib/posthog";
import { getOnboardingAgent } from "@/serverFunctions/onboarding";

export function AgentSetup({
  onConnected,
  onFinish,
  onBack,
}: {
  onConnected: () => void;
  onFinish: () => void;
  onBack: () => void;
}) {
  const { t } = useLocale();
  const { data: connection } = useQuery({
    queryKey: ["onboardingAgent"],
    queryFn: () => getOnboardingAgent(),
    refetchInterval: (query) => (query.state.data ? false : 3_000),
  });

  // Manual connections don't complete onboarding through the OAuth callback.
  // Save once on confirmation, without navigating away from the first task.
  const connected = Boolean(connection);
  const saveCompletion = useEffectEvent(onConnected);
  useEffect(() => {
    if (connected) saveCompletion();
  }, [connected]);

  return (
    <div>
      {connection ? (
        <FirstTask {...connection} />
      ) : (
        <>
          <h1 className="o-ob-title">{t("ui.details.connect_your_agent")}</h1>
          <p className="o-ob-lede">
            {t("ui.details.agent_setup_connected_lede")}
          </p>
          <AgentSetupPanel
            prompt={getAgentSetupPrompt(window.location.origin)}
          />
        </>
      )}
      <div className="o-ob-agent-foot">
        <WizardFooter
          onBack={connection ? undefined : onBack}
          continueAction={
            <Btn variant="quiet" onClick={onFinish}>
              {t("ai.onboarding.go_to_dashboard")}{" "}
              <ArrowRightIcon aria-hidden />
            </Btn>
          }
        />
      </div>
    </div>
  );
}

function FirstTask({
  webChat,
  domain,
}: NonNullable<Awaited<ReturnType<typeof getOnboardingAgent>>>) {
  const { t } = useLocale();
  const chat = ONE_CLICK_INSTALLS.find(({ agent }) => agent === webChat);
  const { question, prompt } = getAgentStarterPrompt(domain);

  return (
    <>
      <p className="o-ob-connected" role="status">
        <CheckIcon className="size-5 text-(--o-good)" aria-hidden />
        {chat
          ? t("ui.details.agent_connected_to", { name: chat.name })
          : t("ui.details.agent_connected")}
      </p>
      <h1 className="o-ob-title">{t("ui.details.agent_now_try_it_out")}</h1>
      <p className="o-ob-question">{question}</p>
      <div className="mt-6 flex flex-col">
        {chat ? (
          <a
            className={btnClass("primary", "lg")}
            href={chat.newChatUrl(prompt)}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              captureClientEvent("onboarding:open_in_agent_click", {
                agent: chat.agent,
              })
            }
          >
            <chat.Icon aria-hidden />
            {t("ui.details.agent_open_in", { name: chat.name })}
          </a>
        ) : (
          <CopyButton
            variant="primary"
            size="lg"
            value={prompt}
            label={t("ui.details.agent_copy_prompt")}
            successMessage={t("ui.details.agent_prompt_copied")}
            onCopy={() => captureClientEvent("onboarding:agent_prompt_copy")}
          />
        )}
      </div>
    </>
  );
}
