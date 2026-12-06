import { useState, type FormEvent, type RefObject } from "react";
import {
  CheckIcon,
  CaretDownIcon,
  InfoIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { useIsMobile } from "@/client/hooks/use-mobile";
import { useLocale } from "@/client/lib/i18n";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import { applyBillingMarkupUsd } from "@/shared/billing";
import {
  RESEARCH_SCOPES,
  RESEARCH_SCOPE_EXAMPLES,
  type ResearchScope,
} from "@/shared/researchScope";
import { BRAND_LOOKUP_MAX_INPUT_LENGTH } from "@/types/schemas/ai-search";
import {
  COMPETITOR_COST_USD,
  CompetitorsField,
  MAX_COMPETITORS,
} from "./BrandCompetitorPicker";
import { SCOPE_DESC_KEYS, SCOPE_LABEL_KEYS } from "./marks";

export { COMPETITOR_COST_USD, MAX_COMPETITORS };

const BRAND_LOOKUP_RAW_COST_USD = 0.85;
export const LOOKUP_COST_USD = isHostedClientAuthMode()
  ? applyBillingMarkupUsd(BRAND_LOOKUP_RAW_COST_USD)
  : BRAND_LOOKUP_RAW_COST_USD;

export type BrandLookupError = {
  field: "query" | "competitors";
  message: string;
};

/**
 * The search bar, thick glass across the content like Keyword Research's:
 * brand or domain · scope · competitors · cost · Search.
 */
export function BrandSearchBar({
  query,
  onQueryChange,
  scope,
  onScopeChange,
  scopeDisabledReason,
  competitors,
  onCompetitorsChange,
  competitorsOpen,
  onCompetitorsOpenChange,
  competitorSuggestions,
  onSubmit,
  validationError,
  inputRef,
}: {
  query: string;
  onQueryChange: (next: string) => void;
  scope: ResearchScope;
  onScopeChange: (next: ResearchScope) => void;
  scopeDisabledReason: string | undefined;
  competitors: string[];
  onCompetitorsChange: (next: string[]) => void;
  competitorsOpen: boolean;
  onCompetitorsOpenChange: (open: boolean) => void;
  competitorSuggestions: string[];
  onSubmit: (event: FormEvent) => void;
  validationError: BrandLookupError | null;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const { t } = useLocale();
  const isMobile = useIsMobile();
  const queryError = validationError?.field === "query";
  const cost =
    LOOKUP_COST_USD + (competitors.length > 0 ? COMPETITOR_COST_USD : 0);

  return (
    <form
      noValidate
      role="search"
      aria-label={t("brand_lookup.title")}
      onSubmit={onSubmit}
    >
      <div
        className="o-search o-lens o-thick o-cast"
        data-glass="search"
        data-invalid={validationError ? "" : undefined}
      >
        <label className="o-q bl-q-field">
          <MagnifyingGlassIcon aria-hidden />
          <input
            ref={inputRef}
            value={query}
            maxLength={BRAND_LOOKUP_MAX_INPUT_LENGTH}
            placeholder={
              isMobile
                ? t("brand_lookup.details.placeholder_mobile")
                : t("brand_lookup.details.placeholder_desktop")
            }
            aria-label={t("brand_lookup.search_card.aria_label")}
            aria-invalid={queryError || undefined}
            aria-describedby={
              validationError ? "brand-lookup-error" : undefined
            }
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </label>
        <div className="o-search-tools">
          <span className="o-vsep" aria-hidden />
          <ScopeMenu
            value={scope}
            onChange={onScopeChange}
            disabledReason={scopeDisabledReason}
          />
          <CompetitorsField
            value={competitors}
            onChange={onCompetitorsChange}
            open={competitorsOpen}
            onOpenChange={onCompetitorsOpenChange}
            suggestions={competitorSuggestions}
            invalid={validationError?.field === "competitors"}
          />
          <span className="o-vsep" aria-hidden />
          <span
            className="bl-cost o-tnum"
            title={
              competitors.length > 0
                ? t("brand_lookup.details.cost_tip_with_comp", {
                    lookup: LOOKUP_COST_USD.toFixed(2),
                    comp: COMPETITOR_COST_USD.toFixed(2),
                  })
                : t("brand_lookup.details.cost_tip_no_comp", {
                    comp: COMPETITOR_COST_USD.toFixed(2),
                  })
            }
          >
            {t("brand_lookup.search_card.est_prefix")}${cost.toFixed(2)}
          </span>
          <button type="submit" className="o-btn o-btn-primary">
            {t("common.search")}
          </button>
        </div>
      </div>
      {validationError ? (
        <p id="brand-lookup-error" role="alert" className="o-search-note o-bad">
          <InfoIcon aria-hidden />
          {validationError.message}
        </p>
      ) : (
        <p className="o-search-note bl-cost-note o-tnum">
          {t("brand_lookup.details.estimated_cost_value", {
            cost: cost.toFixed(2),
          })}
        </p>
      )}
    </form>
  );
}

/**
 * Scope applies to domains only. For a brand name the chip stays in place,
 * greyed, so the bar doesn't reshuffle as you type.
 */
function ScopeMenu({
  value,
  onChange,
  disabledReason,
}: {
  value: ResearchScope;
  onChange: (scope: ResearchScope) => void;
  disabledReason: string | undefined;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabledReason != null}
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet pe-chip bl-scope"
            aria-label={t("brand_lookup.details.scope_aria", {
              label: t(SCOPE_LABEL_KEYS[value]),
            })}
            title={disabledReason}
          />
        }
      >
        <span>{t(SCOPE_LABEL_KEYS[value])}</span>
        <CaretDownIcon aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="o-pop pe-pop gap-0"
      >
        <div className="o-pop-h">
          <b>{t("brand_lookup.details.scope_label")}</b>
        </div>
        <div
          className="o-radio-list"
          role="radiogroup"
          aria-label={t("brand_lookup.details.scope_label")}
        >
          {RESEARCH_SCOPES.map((scope) => (
            <button
              key={scope}
              type="button"
              role="radio"
              className="o-radio"
              aria-checked={scope === value}
              onClick={() => {
                onChange(scope);
                setOpen(false);
              }}
            >
              <span>
                <b>{t(SCOPE_LABEL_KEYS[scope])}</b>
                <small>
                  {t(SCOPE_DESC_KEYS[scope])}
                  <span className="bl-scope-eg">
                    {RESEARCH_SCOPE_EXAMPLES[scope]}
                  </span>
                </small>
              </span>
              <CheckIcon aria-hidden />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
