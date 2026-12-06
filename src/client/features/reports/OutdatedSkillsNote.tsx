import { InfoIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";

/**
 * The agent saved this report in the format an old `seo-report` skill copy
 * carries. Only the person can update their skills, so the page says so.
 */
export function OutdatedSkillsNote() {
  const { t } = useLocale();
  return (
    <div className="o-rd-note" role="note">
      <InfoIcon aria-hidden />
      <span>{t("reports.outdated_skills_desc")}</span>
      <a
        className="o-btn o-btn-quiet o-sm"
        href="https://openseo.so/docs/agent-setup#update-your-skills"
        target="_blank"
        rel="noreferrer"
      >
        {t("reports.update_skills")}
      </a>
    </div>
  );
}
