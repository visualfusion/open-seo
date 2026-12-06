import { useId, useMemo, useState } from "react";
import { AtIcon, CheckIcon, CaretDownIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { useLocale } from "@/client/lib/i18n";
import type { PromptExplorerSearch } from "@/client/features/ai-search/promptExplorerQuery";
import { ignoresWebSearchCountry } from "@/shared/prompt-search-countries";
import { formatModelLabel } from "@/shared/prompt-explorer-labels";
import {
  PROMPT_EXPLORER_MODELS,
  type PromptExplorerModel,
} from "@/types/schemas/ai-search";
import { ModelIcon } from "./marks";

export { AskOptions } from "./PromptAskOptions";

/** The search bar's menus: models, brand, and web search options. */

type Form = PromptExplorerSearch;
type Update = <K extends keyof Form>(key: K, value: Form[K]) => void;

function countryNote(
  model: PromptExplorerModel,
  form: Form,
  blocked: PromptExplorerModel[],
  countryNames: Intl.DisplayNames,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  if (!form.webSearch || form.webSearchCountryCode === "default") return null;
  if (blocked.includes(model))
    return t("brand_lookup.details.pe_cant_search_from_country", {
      country:
        countryNames.of(form.webSearchCountryCode) ?? form.webSearchCountryCode,
    });
  if (ignoresWebSearchCountry(model))
    return t("brand_lookup.details.pe_answers_without_country");
  return null;
}

export function ModelsMenu({
  form,
  update,
  blocked,
  runnable,
}: {
  form: Form;
  update: Update;
  blocked: PromptExplorerModel[];
  runnable: PromptExplorerModel[];
}) {
  const { locale, t } = useLocale();
  const countryNames = useMemo(
    () => new Intl.DisplayNames([locale], { type: "region" }),
    [locale],
  );
  const label =
    runnable.length === 0
      ? t("brand_lookup.details.pe_no_model")
      : runnable.length === 1
        ? formatModelLabel(runnable[0])
        : runnable.length === PROMPT_EXPLORER_MODELS.length
          ? t("brand_lookup.details.pe_all_models")
          : t("brand_lookup.details.pe_count_models", {
              count: runnable.length,
            });
  const toggle = (model: PromptExplorerModel) =>
    update(
      "models",
      form.models.includes(model)
        ? form.models.filter((m) => m !== model)
        : [...form.models, model],
    );

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet pe-chip"
            aria-label={t("brand_lookup.details.pe_models_aria", {
              list:
                runnable.map(formatModelLabel).join(", ") ||
                t("brand_lookup.details.pe_none"),
            })}
          />
        }
      >
        <span className="pe-model-ics" aria-hidden>
          {runnable.map((model) => (
            <ModelIcon key={model} k={model} />
          ))}
        </span>
        <span>{label}</span>
        <CaretDownIcon aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="o-pop pe-pop gap-0"
      >
        <div className="o-pop-h">
          <b>{t("brand_lookup.prompt_explorer.models_label")}</b>
        </div>
        <div
          className="o-radio-list"
          role="group"
          aria-label={t("brand_lookup.prompt_explorer.models_label")}
        >
          {PROMPT_EXPLORER_MODELS.map((model) => {
            const unavailable = blocked.includes(model);
            const on = form.models.includes(model) && !unavailable;
            // At least one model stays chosen.
            const last = on && runnable.length === 1;
            const note = countryNote(model, form, blocked, countryNames, t);
            return (
              <button
                key={model}
                type="button"
                role="checkbox"
                className="o-radio pe-model-opt"
                aria-checked={on}
                aria-disabled={last || undefined}
                disabled={unavailable}
                title={
                  last ? t("brand_lookup.details.pe_keep_one_model") : undefined
                }
                onClick={() => {
                  if (!last) toggle(model);
                }}
              >
                <span className="pe-model-opt-main">
                  <ModelIcon k={model} />
                  <span>
                    <b>{formatModelLabel(model)}</b>
                    {note ? <small>{note}</small> : null}
                  </span>
                </span>
                <CheckIcon aria-hidden />
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Optional brand to look for in each answer. Empty reads "Brand"; once set, the
 * name shows and a clear button takes the chevron's place.
 */
export function BrandField({
  value,
  onChange,
  suggestions,
}: {
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const id = useId();
  const set = value.trim() !== "";
  const picks = suggestions.filter(
    (name) => name.toLowerCase() !== value.trim().toLowerCase(),
  );
  return (
    <div className="o-market">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              className={cn(
                "o-btn o-btn-quiet pe-chip min-w-0",
                set ? "pe-chip-set" : "pe-chip-empty",
              )}
              aria-label={
                set
                  ? t("brand_lookup.details.pe_highlighted_brand_aria", {
                      value,
                    })
                  : t("brand_lookup.details.pe_highlight_a_brand")
              }
            />
          }
        >
          <AtIcon aria-hidden />
          <span className="pe-chip-text">
            {set ? value : t("brand_lookup.details.pe_brand_chip")}
          </span>
          {set ? null : <CaretDownIcon aria-hidden />}
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={10}
          className="o-pop pe-pop gap-0"
        >
          <div className="o-pop-h">
            <b>{t("brand_lookup.details.pe_highlight_a_brand")}</b>
            <span>{t("brand_lookup.details.pe_optional")}</span>
          </div>
          <div className="o-pop-field">
            <label className="o-field" htmlFor={id}>
              <AtIcon aria-hidden />
              <input
                id={id}
                value={value}
                placeholder={t("brand_lookup.details.pe_brand_placeholder")}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    setOpen(false);
                  }
                }}
              />
            </label>
          </div>
          {picks.length > 0 ? (
            <div className="o-pop-field">
              <span className="o-pop-label">
                {t("brand_lookup.details.pe_suggestions")}
              </span>
              <div className="pe-picks">
                {picks.map((name, index) => (
                  <button
                    key={name}
                    type="button"
                    className="o-preset"
                    onClick={() => {
                      onChange(name);
                      setOpen(false);
                    }}
                  >
                    {name}
                    {index === 0 && suggestions[0] === name ? (
                      <span className="pe-pick-note">
                        {t("brand_lookup.details.pe_yours")}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      {set ? (
        <button
          type="button"
          className="o-clear"
          aria-label={t("brand_lookup.details.pe_clear_brand")}
          onClick={() => onChange("")}
        >
          <XIcon aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
