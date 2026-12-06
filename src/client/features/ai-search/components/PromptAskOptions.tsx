import { useId, useMemo } from "react";
import { sortBy } from "remeda";
import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/client/components/ui/combobox";
import { useLocale } from "@/client/lib/i18n";
import type { PromptExplorerSearch } from "@/client/features/ai-search/promptExplorerQuery";
import {
  WEB_SEARCH_COUNTRY_CODES,
  supportsWebSearchCountry,
} from "@/shared/prompt-search-countries";
import type { WebSearchCountrySelection } from "@/types/schemas/ai-search";
import { ToggleRow } from "./marks";

type Form = PromptExplorerSearch;
type Update = <K extends keyof Form>(key: K, value: Form[K]) => void;

function buildCountryItems(
  locale: string,
  noCountryLabel: string,
): Array<{ value: WebSearchCountrySelection; label: string }> {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  return [
    { value: "default", label: noCountryLabel },
    ...sortBy(
      WEB_SEARCH_COUNTRY_CODES.map((code) => ({
        value: code,
        label: names.of(code) ?? code,
      })),
      (item) => item.label,
    ),
  ];
}

/** Web search and its country. They apply to the next ask. */
export function AskOptions({
  form,
  update,
  defaultCountry,
}: {
  form: Form;
  update: Update;
  defaultCountry: WebSearchCountrySelection;
}) {
  const { locale, t } = useLocale();
  const webId = useId();
  const countryId = useId();
  const noCountryLabel = t("brand_lookup.details.pe_no_country");
  const countryItems = useMemo(
    () => buildCountryItems(locale, noCountryLabel),
    [locale, noCountryLabel],
  );
  const changed = [
    !form.webSearch,
    form.webSearch && form.webSearchCountryCode !== defaultCountry,
  ].filter(Boolean).length;
  // Countries no chosen model can use are left out, except the current one.
  const items = countryItems.filter(
    (item) =>
      item.value === "default" ||
      item.value === form.webSearchCountryCode ||
      form.models.some((model) => supportsWebSearchCountry(model, item.value)),
  );

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet"
            aria-label={
              changed > 0
                ? t("brand_lookup.details.pe_options_changed_aria", { changed })
                : t("brand_lookup.details.pe_options")
            }
          />
        }
      >
        <SlidersHorizontalIcon aria-hidden />
        <span className="o-lbl">{t("brand_lookup.details.pe_options")}</span>
        {changed > 0 ? <span className="o-badge">{changed}</span> : null}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="o-pop pe-pop gap-0"
      >
        <div className="o-pop-h">
          <b>{t("brand_lookup.details.pe_options")}</b>
          <span>{t("brand_lookup.details.pe_apply_next_ask")}</span>
        </div>
        <ToggleRow
          id={webId}
          label={t("brand_lookup.details.pe_let_models_search")}
          help={t("brand_lookup.details.pe_let_models_search_help")}
          checked={form.webSearch}
          onChange={(checked) => update("webSearch", checked)}
        />
        <div className="o-pop-sep" />
        <div
          className="o-pop-field"
          data-disabled={form.webSearch ? undefined : ""}
        >
          <label className="o-pop-label" htmlFor={countryId}>
            {t("brand_lookup.details.pe_search_from_country")}
          </label>
          <Combobox
            items={items}
            value={
              countryItems.find(
                (item) => item.value === form.webSearchCountryCode,
              ) ?? null
            }
            itemToStringLabel={(item) => item.label}
            autoHighlight
            onValueChange={(item) => {
              if (item) update("webSearchCountryCode", item.value);
            }}
            disabled={!form.webSearch}
          >
            <ComboboxInput
              id={countryId}
              placeholder={t(
                "brand_lookup.prompt_explorer.search_countries_placeholder",
              )}
              className="w-full"
            />
            <ComboboxContent>
              <ComboboxEmpty>
                {t("brand_lookup.prompt_explorer.no_countries_match")}
              </ComboboxEmpty>
              <ComboboxList>
                {(item: (typeof countryItems)[number]) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          {form.webSearch ? null : (
            <p className="pe-pop-hint">
              {t("brand_lookup.details.pe_turn_on_web_search")}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
