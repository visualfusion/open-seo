import type { KeywordIntent } from "@/types/keywords";
import { cssVars } from "./format";
import { getTranslation, useLocale } from "@/client/lib/i18n";

/* SEO metric displays shared by every page that shows keywords. */

type Band = { label: string; color: string; text: string };

/** Organic ranking difficulty, 0–100, in four bands. */
export function difficultyBand(value: number | null | undefined): Band | null {
  if (value == null) return null;
  if (value < 30)
    return {
      label: getTranslation("ui.details.difficulty_easy"),
      color: "var(--o-kd-1)",
      text: "var(--o-kd-1-text)",
    };
  if (value < 50)
    return {
      label: getTranslation("ui.details.difficulty_medium"),
      color: "var(--o-kd-2)",
      text: "var(--o-kd-2-text)",
    };
  if (value < 70)
    return {
      label: getTranslation("ui.details.difficulty_hard"),
      color: "var(--o-kd-3)",
      text: "var(--o-kd-3-text)",
    };
  return {
    label: getTranslation("ui.details.difficulty_very_hard"),
    color: "var(--o-kd-4)",
    text: "var(--o-kd-4-text)",
  };
}

/** Paid-search competition, 0–1. */
export function competitionLabel(value: number | null | undefined) {
  if (value == null) return null;
  if (value < 0.34) return getTranslation("ui.details.competition_low");
  if (value < 0.67) return getTranslation("ui.details.competition_medium");
  return getTranslation("ui.details.competition_high");
}

export const INTENT_LABEL_KEYS: Record<KeywordIntent, string> = {
  informational: "ui.details.intent_informational",
  commercial: "ui.details.intent_commercial",
  transactional: "ui.details.intent_transactional",
  navigational: "ui.details.intent_navigational",
  unknown: "ui.details.intent_unknown",
};

export function intentColor(intent: KeywordIntent) {
  return `var(--o-intent-${intent})`;
}

export function IntentLabel({ intent }: { intent: KeywordIntent }) {
  const { t } = useLocale();
  return (
    <span className="o-intent">
      <i className="o-dot" style={cssVars({ "--c": intentColor(intent) })} />
      <span className="truncate">{t(INTENT_LABEL_KEYS[intent])}</span>
    </span>
  );
}

export function Difficulty({ value }: { value: number | null }) {
  const { t } = useLocale();
  const band = difficultyBand(value);
  if (value == null || !band) return <span className="o-nil">–</span>;
  return (
    <span
      className="o-kd"
      title={t("ui.details.difficulty_to_rank", { v1: band.label })}
    >
      <span className="o-mini" aria-hidden>
        <i
          style={{ width: `${Math.max(4, value)}%`, background: band.color }}
        />
      </span>
      <span className="o-n o-tnum">{value}</span>
    </span>
  );
}
