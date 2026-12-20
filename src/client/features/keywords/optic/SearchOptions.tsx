import { useId, useRef } from "react";
import { CheckIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import {
  RESULT_LIMITS,
  type KeywordMode,
} from "@/client/features/keywords/keywordResearchTypes";
import { isLabsLocationCode } from "@/client/features/keywords/locations";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import { Seg, Switch } from "@/client/components/optic";

const MODE_ITEMS: { value: KeywordMode; labelKey: string; helpKey: string }[] =
  [
    {
      value: "auto",
      labelKey: "keywords.options.sources.auto",
      helpKey: "keywords.options.sources.auto_help",
    },
    {
      value: "suggestions",
      labelKey: "keywords.options.sources.suggestions",
      helpKey: "keywords.options.sources.suggestions_help",
    },
    {
      value: "ideas",
      labelKey: "keywords.options.sources.ideas",
      helpKey: "keywords.options.sources.ideas_help",
    },
    {
      value: "related",
      labelKey: "keywords.options.sources.related",
      helpKey: "keywords.options.sources.related_help",
    },
  ];

/** The settings most people leave at their defaults. They apply to the next search. */
export function SearchOptions({
  controller,
}: {
  controller: KeywordResearchControllerState;
}) {
  const { t } = useLocale();
  const googleAdsOnlyNote = t("keywords.options.google_ads_only_note");
  const {
    controlsForm,
    preferredGroupKeywords: groupKeywords,
    setPreferredGroupKeywords: setGroupKeywords,
  } = controller;
  const clickstreamId = useId();
  const groupId = useId();
  const popupRef = useRef<HTMLDivElement>(null);

  return (
    <controlsForm.Subscribe selector={(state) => state.values}>
      {(values) => {
        // Google-Ads-only countries ignore source, clickstream and grouping.
        const labs = isLabsLocationCode(values.locationCode);
        const local = Boolean(values.locationName);
        // Options that don't apply to this search don't count.
        const changedCount = [
          values.resultLimit !== RESULT_LIMITS[0],
          labs && values.mode !== "auto",
          labs && !local && values.clickstream,
          labs && groupKeywords,
        ].filter(Boolean).length;

        return (
          <Popover>
            <PopoverTrigger
              render={
                <button
                  type="button"
                  className="o-btn o-btn-quiet"
                  aria-label={
                    changedCount > 0
                      ? t("keywords.optic.options_changed_aria", {
                          count: changedCount,
                        })
                      : t("keywords.options.title")
                  }
                />
              }
            >
              <SlidersHorizontalIcon aria-hidden />
              <span className="o-lbl">
                {t("keywords.search_bar.options_button")}
              </span>
              {changedCount > 0 ? (
                <span className="o-badge">{changedCount}</span>
              ) : null}
            </PopoverTrigger>
            <PopoverContent
              ref={popupRef}
              align="end"
              sideOffset={10}
              className="o-pop gap-0"
              // A click opens onto the popup, so no control lights a focus
              // ring nobody asked for; the keyboard still lands on the first.
              initialFocus={(type) => type === "keyboard" || popupRef.current}
            >
              <div className="o-pop-h">
                <b>{t("keywords.options.title")}</b>
                <span>{t("keywords.optic.apply_next_search")}</span>
              </div>

              <div className="o-pop-field">
                <span className="o-pop-label">
                  {t("keywords.optic.ideas_to_fetch")}
                </span>
                <controlsForm.Field name="resultLimit">
                  {(field) => (
                    <Seg
                      block
                      label={t("keywords.optic.ideas_to_fetch")}
                      value={field.state.value}
                      onChange={(limit) => field.handleChange(limit)}
                      options={RESULT_LIMITS.map((limit) => ({
                        value: limit,
                        label: `${limit}`,
                      }))}
                    />
                  )}
                </controlsForm.Field>
              </div>

              <div className="o-pop-field">
                <span className="o-pop-label" id={`${clickstreamId}-source`}>
                  {t("keywords.options.source_label")}
                  {labs ? "" : ` · ${googleAdsOnlyNote}`}
                </span>
                <controlsForm.Field name="mode">
                  {(field) => (
                    <div
                      className="o-radio-list"
                      role="radiogroup"
                      aria-labelledby={`${clickstreamId}-source`}
                    >
                      {MODE_ITEMS.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          role="radio"
                          className="o-radio"
                          aria-checked={
                            labs
                              ? field.state.value === item.value
                              : item.value === "auto"
                          }
                          disabled={!labs}
                          onClick={() => field.handleChange(item.value)}
                        >
                          <span>
                            <b>{t(item.labelKey)}</b>
                            <small>{t(item.helpKey)}</small>
                          </span>
                          <CheckIcon aria-hidden />
                        </button>
                      ))}
                    </div>
                  )}
                </controlsForm.Field>
              </div>

              <div className="o-pop-sep" />

              <controlsForm.Field name="clickstream">
                {(field) => (
                  <ToggleRow
                    id={clickstreamId}
                    label={t("keywords.options.clickstream_label")}
                    help={
                      !labs
                        ? googleAdsOnlyNote
                        : local
                          ? t("keywords.optic.clickstream_local_help")
                          : t("keywords.optic.clickstream_help")
                    }
                    // The saved choice returns when the option applies again.
                    checked={labs && !local && field.state.value}
                    disabled={!labs || local}
                    onChange={(checked) => field.handleChange(checked)}
                  />
                )}
              </controlsForm.Field>
              <ToggleRow
                id={groupId}
                label={t("keywords.optic.group_keywords_label")}
                help={
                  labs
                    ? t("keywords.optic.group_keywords_help")
                    : googleAdsOnlyNote
                }
                checked={labs && groupKeywords}
                disabled={!labs}
                onChange={setGroupKeywords}
              />
            </PopoverContent>
          </Popover>
        );
      }}
    </controlsForm.Subscribe>
  );
}

function ToggleRow({
  id,
  label,
  help,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  checked: boolean;
  disabled: boolean;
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
