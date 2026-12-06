import type { ReactNode } from "react";
import { Switch } from "@/client/components/optic";
import { EngineIcon } from "@/client/features/ai-visibility/EngineIcon";
import { getCurrentLocale, getTranslation } from "@/client/lib/i18n";
import type { AiEngine } from "@/shared/ai-visibility";
import type { ResearchScope } from "@/shared/researchScope";

const ENGINES = {
  chat_gpt: "chatgpt",
  claude: "claude",
  gemini: "gemini",
  perplexity: "perplexity",
  google: "google_ai_overview",
} as const satisfies Record<string, AiEngine>;

export const SCOPE_LABEL_KEYS: Record<ResearchScope, string> = {
  exact_url: "brand_lookup.details.scope_exact_url_label",
  subfolder: "brand_lookup.details.scope_subfolder_label",
  domain: "brand_lookup.details.scope_domain_label",
  subdomains: "brand_lookup.details.scope_subdomains_label",
};

export const SCOPE_DESC_KEYS: Record<ResearchScope, string> = {
  exact_url: "brand_lookup.details.scope_exact_url_desc",
  subfolder: "brand_lookup.details.scope_subfolder_desc",
  domain: "brand_lookup.details.scope_domain_desc",
  subdomains: "brand_lookup.details.scope_subdomains_desc",
};

/** A model's or platform's logo (chat_gpt, claude, gemini, perplexity, google). */
export function ModelIcon({ k }: { k: keyof typeof ENGINES }) {
  return <EngineIcon engine={ENGINES[k]} className="pe-model-ic" aria-hidden />;
}

/** "5 min. ago", "3 hr. ago", "yesterday". */
export function ago(timestamp: number) {
  if (Number.isNaN(timestamp)) return "";
  const locale = getCurrentLocale();
  const minutes = Math.round((timestamp - Date.now()) / 60_000);
  if (Math.abs(minutes) < 1) {
    return getTranslation("brand_lookup.results.just_now", locale);
  }
  const relative = new Intl.RelativeTimeFormat(locale, {
    numeric: "auto",
    style: "short",
  });
  if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relative.format(hours, "hour");
  return relative.format(Math.round(hours / 24), "day");
}

/** A setting with its explanation on the left and a switch on the right. */
export function ToggleRow({
  id,
  label,
  help,
  checked,
  disabled = false,
  onChange,
}: {
  id: string;
  label: string;
  help: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="o-toggle-row" data-disabled={disabled ? "" : undefined}>
      <span>
        <b id={`${id}-label`}>{label}</b>
        <small id={`${id}-help`}>{help}</small>
      </span>
      <Switch
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help`}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}
