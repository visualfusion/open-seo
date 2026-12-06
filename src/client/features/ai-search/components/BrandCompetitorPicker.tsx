import { useId, useState } from "react";
import { CaretDownIcon, UsersIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { useLocale } from "@/client/lib/i18n";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import { applyBillingMarkupUsd } from "@/shared/billing";

export const MAX_COMPETITORS = 5;
const BRAND_LOOKUP_COMPETITOR_RAW_COST_USD = 0.2;
export const COMPETITOR_COST_USD = isHostedClientAuthMode()
  ? applyBillingMarkupUsd(BRAND_LOOKUP_COMPETITOR_RAW_COST_USD)
  : BRAND_LOOKUP_COMPETITOR_RAW_COST_USD;

/** Split typed text into competitors, keeping order and dropping repeats. */
function addCompetitors(current: string[], text: string) {
  const next = [...current];
  for (const part of text.split(",")) {
    const name = part.trim();
    if (!name) continue;
    if (next.some((item) => item.toLowerCase() === name.toLowerCase()))
      continue;
    if (next.length >= MAX_COMPETITORS) break;
    next.push(name);
  }
  return next;
}

/**
 * Up to five competitors for Share of Voice. Empty reads "Competitors"; once
 * some are set, the first shows with a count and a clear button takes the
 * chevron's place.
 */
export function CompetitorsField({
  value,
  onChange,
  open,
  onOpenChange,
  suggestions,
  invalid,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suggestions: string[];
  invalid: boolean;
}) {
  const { t } = useLocale();
  const id = useId();
  const [text, setText] = useState("");
  const set = value.length > 0;
  const full = value.length >= MAX_COMPETITORS;
  const picks = suggestions.filter(
    (name) => !value.some((item) => item.toLowerCase() === name.toLowerCase()),
  );
  const commit = () => {
    if (!text.trim()) return;
    onChange(addCompetitors(value, text));
    setText("");
  };

  return (
    <div className="o-market">
      <Popover
        open={open}
        onOpenChange={(next) => {
          // Text typed but not yet added still counts when the popover closes.
          if (!next) commit();
          onOpenChange(next);
        }}
      >
        <PopoverTrigger
          render={
            <button
              type="button"
              className={cn(
                "o-btn o-btn-quiet pe-chip min-w-0",
                set ? "pe-chip-set" : "pe-chip-empty",
                invalid && "bl-chip-bad",
              )}
              aria-label={
                set
                  ? t("brand_lookup.details.comp_set_aria", {
                      list: value.join(", "),
                    })
                  : t("brand_lookup.details.comp_add_aria")
              }
              title={set ? value.join(", ") : undefined}
            />
          }
        >
          <UsersIcon aria-hidden />
          <span className="pe-chip-text">
            {set ? value[0] : t("brand_lookup.search_card.comp_aria")}
          </span>
          {value.length > 1 ? (
            <span className="bl-chip-more o-tnum">+{value.length - 1}</span>
          ) : null}
          {set ? null : <CaretDownIcon aria-hidden />}
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={10}
          className="o-pop pe-pop bl-comp-pop gap-0"
        >
          <div className="o-pop-h">
            <b>{t("brand_lookup.details.compare_with_competitors")}</b>
            <span className="o-tnum">
              {t("brand_lookup.details.count_of_max", {
                count: value.length,
                max: MAX_COMPETITORS,
              })}
            </span>
          </div>
          {set ? (
            <ul className="bl-comp-list">
              {value.map((name) => (
                <li key={name} className="o-chip">
                  <span className="bl-comp-name" title={name}>
                    {name}
                  </span>
                  <button
                    type="button"
                    className="o-x"
                    aria-label={t("brand_lookup.details.remove_item", { name })}
                    onClick={() =>
                      onChange(value.filter((item) => item !== name))
                    }
                  >
                    <XIcon aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="o-pop-field">
            <label
              className="o-field"
              htmlFor={id}
              data-disabled={full ? "" : undefined}
            >
              <UsersIcon aria-hidden />
              <input
                id={id}
                value={text}
                disabled={full}
                placeholder={
                  full
                    ? t("brand_lookup.details.comp_full_placeholder")
                    : t("brand_lookup.details.comp_input_placeholder")
                }
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  const next = event.target.value;
                  // A comma adds what came before it.
                  if (next.includes(",")) {
                    onChange(addCompetitors(value, next));
                    setText("");
                  } else setText(next);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (text.trim()) commit();
                    else onOpenChange(false);
                  } else if (
                    event.key === "Backspace" &&
                    text === "" &&
                    value.length > 0
                  ) {
                    onChange(value.slice(0, -1));
                  }
                }}
              />
            </label>
            <p className="pe-pop-hint">
              {t("brand_lookup.details.comp_adds_cost", {
                cost: COMPETITOR_COST_USD.toFixed(2),
              })}
            </p>
          </div>
          {picks.length > 0 && !full ? (
            <div className="o-pop-field">
              <span className="o-pop-label">
                {t("brand_lookup.details.competitors_you_track")}
              </span>
              <div className="pe-picks">
                {picks.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className="o-preset"
                    onClick={() => onChange(addCompetitors(value, name))}
                  >
                    {name}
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
          aria-label={t("brand_lookup.details.clear_competitors")}
          onClick={() => onChange([])}
        >
          <XIcon aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
