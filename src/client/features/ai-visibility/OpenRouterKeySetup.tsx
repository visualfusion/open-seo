import { Link } from "@tanstack/react-router";
import { KeyIcon } from "@phosphor-icons/react";
import { Btn, btnClass, Panel } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { GateFrame } from "@/client/features/projects/GateFrame";

export function OpenRouterKeySetup({
  onConfirm,
  pending,
}: {
  onConfirm: () => void;
  pending: boolean;
}) {
  const { t } = useLocale();
  return (
    <GateFrame>
      <Panel labelledBy="openrouter-key-title">
        <div className="o-msg o-msg-page">
          <span className="o-ic o-warn">
            <KeyIcon aria-hidden />
          </span>
          <h3 id="openrouter-key-title">
            {t("ai_visibility.details.add_an_openrouter_api_key")}
          </h3>
          <p>
            {t(
              "ai_visibility.details.ai_visibility_uses_openrouter_and_suggest",
            )}
          </p>
          <p>
            {t("ai_visibility.details.create_a_key_on_it_as")}{" "}
            <code>OPENROUTER_API_KEY</code>
            {t(
              "ai_visibility.details.restart_openseo_then_confirm_here_the",
            )}{" "}
            <Link to="/help/openrouter-api-key">
              {t("ai_visibility.details.openrouter_setup_guide")}
            </Link>{" "}
            {t("ai_visibility.details.has_the_steps_for_each_deployment")}
          </p>
          <div className="o-actions">
            <Btn variant="primary" pending={pending} onClick={onConfirm}>
              {t("ai_visibility.details.confirm_api_key")}
            </Btn>
            <a
              href="https://openrouter.ai/settings/keys"
              target="_blank"
              rel="noreferrer"
              className={btnClass("secondary")}
            >
              {t("ai_visibility.details.open_openrouter_keys")}
            </a>
          </div>
        </div>
      </Panel>
    </GateFrame>
  );
}
