import { Link } from "@tanstack/react-router";
import {
  CopyIcon,
  LayoutIcon,
  ChatCenteredTextIcon,
  PlugIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Panel, PanelHead, Spinner } from "@/client/components/optic";
import { copyText } from "@/client/lib/clipboard";
import { useLocale } from "@/client/lib/i18n";

/** Prompts that make an agent write and save a report. */
const PROMPT_KEYS = [
  {
    textKey: "reports.prompt_audit_text",
    noteKey: "reports.prompt_audit_note",
  },
  {
    textKey: "reports.prompt_competitor_text",
    noteKey: "reports.prompt_competitor_note",
  },
  {
    textKey: "reports.prompt_keywords_text",
    noteKey: "reports.prompt_keywords_note",
  },
] as const;

const GHOST_TITLES = [58, 44, 66, 38, 52];

/** The list's shape while it loads, so nothing jumps when it arrives. */
export function ReportsLoading() {
  const { t } = useLocale();
  return (
    <Panel className="o-results">
      <PanelHead title={t("reports.all_reports")} />
      <div className="o-load-line o-rp-load" role="status">
        <Spinner />
        <span>{t("reports.loading_reports")}</span>
      </div>
      <div className="o-tbl o-skeleton o-rp-ghost" aria-hidden>
        {GHOST_TITLES.map((width, index) => (
          <div key={index} className="o-row">
            <span className="o-cell o-rp-title">
              <span className="o-ghost" style={{ width: 16, height: 16 }} />
              <span className="o-ghost" style={{ width: `${width}%` }} />
            </span>
            <span className="o-cell">
              <span className="o-ghost" style={{ width: 96 }} />
            </span>
            <span className="o-cell o-rp-ghost-by">
              <span className="o-ghost" style={{ width: 88 }} />
            </span>
            <span className="o-cell">
              <span
                className="o-ghost"
                style={{ width: 64, marginLeft: "auto" }}
              />
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/** No reports yet: how they get here, and the prompts that make one. */
export function ReportsStart({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const copy = async (text: string) => {
    try {
      await copyText(text);
      toast.success(t("reports.prompt_copied"));
    } catch {
      toast.error(t("reports.couldnt_copy_clipboard"));
    }
  };
  return (
    <div className="o-start o-rp-start">
      <section className="o-panel o-thick o-cast" aria-labelledby="ask-title">
        <div className="o-sub-head">
          <h2 className="o-sub-title o-rp-sub" id="ask-title">
            <ChatCenteredTextIcon aria-hidden />
            {t("reports.ask_agent_title")}
          </h2>
        </div>
        <ul className="o-tiles">
          {PROMPT_KEYS.map((prompt) => {
            const text = t(prompt.textKey);
            return (
              <li key={prompt.textKey}>
                <button
                  type="button"
                  className="o-tile o-rp-prompt"
                  title={t("reports.copy_prompt_title")}
                  onClick={() => void copy(text)}
                >
                  <ChatCenteredTextIcon aria-hidden />
                  <span className="o-tile-main">
                    <b>{text}</b>
                    <small>{t(prompt.noteKey)}</small>
                  </span>
                  <CopyIcon className="o-rp-copy" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section
        className="o-panel o-thick o-cast o-rp-connect"
        aria-labelledby="connect-title"
      >
        <div className="o-sub-head">
          <h2 className="o-sub-title o-rp-sub" id="connect-title">
            <PlugIcon aria-hidden />
            {t("reports.connect_agent_title")}
          </h2>
        </div>
        <p className="o-rp-lede">{t("reports.connect_agent_desc")}</p>
        <div className="o-rp-actions">
          <Link className="o-btn o-btn-primary" to="/ai">
            {t("reports.set_up_agent")}
          </Link>
        </div>
        <div className="o-rp-aside">
          <h3 className="o-sub-title o-rp-sub">
            <LayoutIcon aria-hidden />
            {t("reports.templates")}
          </h3>
          <p className="o-rp-lede">{t("reports.templates_start_desc")}</p>
          <div className="o-rp-actions">
            <Link
              className="o-btn o-btn-secondary o-sm"
              to="/p/$projectId/reports/templates"
              params={{ projectId }}
            >
              {t("reports.create_a_template")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
