import { useId, useState, type ReactNode } from "react";
import { MinusIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import {
  FilterChip,
  FilterSheet,
  Seg,
  Switch,
} from "@/client/components/optic";
import { DEFAULT_BACKLINKS_SPAM_THRESHOLD } from "@/types/schemas/backlinks";
import { countFilterConditions } from "../backlinksFilterTypes";
import { RangeField } from "./RangeField";
import { filterChips, scaleProps, type FilterGroup } from "./filterGroups";

/**
 * Applied filters as chips, and the Filter button that edits them in a sheet;
 * the caller places the two, so the button never moves as chips come and go.
 * The sheet edits a draft and applies when it closes, so the table never
 * changes under it. Filters run on the provider, so there is no live count;
 * instead the sheet keeps the request within the provider's condition budget.
 */
export function FilterControls<T extends Record<string, string>>({
  noun,
  groups,
  values,
  empty,
  limit,
  spamHidden,
  onApply,
  children,
}: {
  /** What the rows are, for the sheet's title: "links". */
  noun: string;
  groups: FilterGroup<T>[];
  /** The applied filters. */
  values: T;
  empty: T;
  /** The most conditions one request can carry, given the spam switch. */
  limit: (spamHidden: boolean) => number;
  /** Links only: whether likely spam is hidden. */
  spamHidden?: boolean;
  onApply: (next: T, spamHidden: boolean) => void;
  /** Lays out the Filter button and the applied filters' chips. */
  children: (parts: { button: ReactNode; chips: ReactNode }) => ReactNode;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<T>(values);
  const [draftSpam, setDraftSpam] = useState(spamHidden ?? false);
  const chips = filterChips(groups, values, t);
  const used = countFilterConditions(draft);
  const max = limit(draftSpam);
  const over = used - max;
  const changed =
    draftSpam !== (spamHidden ?? false) ||
    Object.keys(empty).some((key) => draft[key] !== values[key]);

  const openSheet = () => {
    setDraft(values);
    setDraftSpam(spamHidden ?? false);
    // Bring the table up under the search bar first, so the sheet opens below
    // its button with the table in view.
    document
      .querySelector(".o-results")
      ?.scrollIntoView({ block: "start", behavior: "instant" });
    setOpen(true);
  };
  // Closing applies the draft. Over the budget the request would fail, so the
  // sheet stays open and says what to remove.
  const close = () => {
    if (over > 0) return;
    if (changed) onApply(draft, draftSpam);
    setOpen(false);
  };
  const patch = (next: Record<string, string>) =>
    setDraft((current) => ({ ...current, ...next }));

  const button = (
    <FilterSheet
      open={open}
      onOpen={openSheet}
      onClose={close}
      active={chips.length}
      className="o-area-backlinks bl-filter-pop"
    >
      <div className="o-pop-h">
        <b>{t("backlinks.optic.filter_title", { noun })}</b>
        <span>{t("keywords.optic.applies_on_close")}</span>
      </div>
      <div className="o-filter-body">
        {groups.map((group) => (
          <Group
            key={group.kind === "range" ? group.min : group.kind}
            group={group}
            draft={draft}
            patch={patch}
            spam={
              spamHidden === undefined
                ? undefined
                : { hidden: draftSpam, onChange: setDraftSpam }
            }
          />
        ))}
      </div>
      <div className="o-filter-foot">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          disabled={used === 0 && !draftSpam}
          onClick={() => {
            setDraft(empty);
            setDraftSpam(false);
          }}
        >
          {t("ui.details.clear_all")}
        </button>
        <BudgetNote used={used} max={max} />
        <button
          type="button"
          className="o-btn o-btn-primary o-sm"
          disabled={over > 0}
          onClick={close}
        >
          {changed
            ? t("domain.filter_panel.apply_filters")
            : t("keywords.options.done")}
        </button>
      </div>
    </FilterSheet>
  );
  const chipList =
    spamHidden || chips.length > 0 ? (
      <>
        {spamHidden ? (
          <FilterChip
            value={t("backlinks.optic.spam_chip")}
            onEdit={openSheet}
            onRemove={() => onApply(values, false)}
            removeLabel={t("backlinks.optic.show_spam_too")}
          />
        ) : null}
        {chips.map((chip) => (
          <FilterChip
            key={chip.id}
            name={chip.name}
            value={chip.value}
            onEdit={openSheet}
            removeLabel={t("backlinks.optic.remove_filter_aria", {
              name: (chip.name || chip.value).toLowerCase(),
            })}
            onRemove={() =>
              onApply(
                {
                  ...values,
                  ...Object.fromEntries(chip.keys.map((key) => [key, ""])),
                },
                spamHidden ?? false,
              )
            }
          />
        ))}
      </>
    ) : null;
  return children({ button, chips: chipList });
}

/**
 * The provider takes a limited number of filter conditions per request, and
 * each word and each range is one. Quiet until it matters.
 */
function BudgetNote({ used, max }: { used: number; max: number }) {
  const { t } = useLocale();
  const over = used - max;
  if (over > 0) {
    return (
      <span className="bl-budget bl-bad" role="status">
        {over === 1
          ? t("backlinks.optic.over_budget_inline_one", { max })
          : t("backlinks.optic.over_budget_inline_many", { over, max })}
      </span>
    );
  }
  if (used > 0 && max - used <= 1) {
    return (
      <span className="bl-budget" role="status">
        {max - used === 0
          ? t("backlinks.optic.conditions_left_zero")
          : t("backlinks.optic.conditions_left_one")}
      </span>
    );
  }
  return <span className="bl-budget" />;
}

function Group<T extends Record<string, string>>({
  group,
  draft,
  patch,
  spam,
}: {
  group: FilterGroup<T>;
  draft: T;
  patch: (next: Record<string, string>) => void;
  spam?: { hidden: boolean; onChange: (hidden: boolean) => void };
}) {
  const { t } = useLocale();
  const id = useId();
  if (group.kind === "terms") {
    const set =
      draft[group.include].trim() !== "" || draft[group.exclude].trim() !== "";
    return (
      <div className="o-fgroup">
        <div className="o-fgroup-h">
          <b>{group.what}</b>
          <span className="o-hint">
            {t("backlinks.optic.separate_words_commas")}
          </span>
          {set ? (
            <button
              type="button"
              onClick={() =>
                patch({ [group.include]: "", [group.exclude]: "" })
              }
            >
              {t("keywords.optic.clear")}
            </button>
          ) : null}
        </div>
        <div className="o-terms">
          <label>
            <span>{t("backlinks.optic.contains_any_of")}</span>
            <span className="o-field">
              <MagnifyingGlassIcon aria-hidden />
              <input
                value={draft[group.include]}
                placeholder={group.includePlaceholder}
                onChange={(event) =>
                  patch({ [group.include]: event.target.value })
                }
              />
            </span>
          </label>
          <label>
            <span>{t("backlinks.optic.contains_none_of")}</span>
            <span className="o-field">
              <MinusIcon aria-hidden />
              <input
                value={draft[group.exclude]}
                placeholder={group.excludePlaceholder}
                onChange={(event) =>
                  patch({ [group.exclude]: event.target.value })
                }
              />
            </span>
          </label>
        </div>
      </div>
    );
  }
  if (group.kind === "range") {
    return (
      <RangeField
        title={group.title}
        {...scaleProps(group.scale)}
        min={draft[group.min]}
        max={draft[group.max]}
        presets={group.presets}
        onChange={(min, max) => patch({ [group.min]: min, [group.max]: max })}
      />
    );
  }
  const linkType: string = draft[group.linkType] || "all";
  return (
    <div className="o-fgroup">
      <div className="o-fgroup-h">
        <b>{t("backlinks.optic.which_links")}</b>
      </div>
      <Seg
        block
        label={t("backlinks.optic.follow_label")}
        value={linkType}
        onChange={(value) =>
          patch({
            [group.linkType]: value === "all" ? "" : value,
          })
        }
        options={[
          { value: "all", label: t("keywords.optic.any") },
          { value: "dofollow", label: t("backlinks.optic.follow") },
          {
            value: "nofollow",
            label: t("backlinks.filters.link_type_nofollow"),
          },
        ]}
      />
      <div className="bl-toggles">
        {spam ? (
          <ToggleRow
            id={`${id}-spam`}
            label={t("backlinks.optic.hide_likely_spam")}
            help={t("backlinks.optic.hide_likely_spam_help", {
              threshold: DEFAULT_BACKLINKS_SPAM_THRESHOLD,
            })}
            checked={spam.hidden}
            onChange={spam.onChange}
          />
        ) : null}
        <ToggleRow
          id={`${id}-lost`}
          label={t("backlinks.optic.hide_lost_links")}
          help={t("backlinks.optic.hide_lost_links_help")}
          checked={draft[group.hideLost] === "true"}
          onChange={(checked) =>
            patch({ [group.hideLost]: checked ? "true" : "" })
          }
        />
        <ToggleRow
          id={`${id}-broken`}
          label={t("backlinks.optic.hide_broken_links")}
          help={t("backlinks.optic.hide_broken_links_help")}
          checked={draft[group.hideBroken] === "true"}
          onChange={(checked) =>
            patch({ [group.hideBroken]: checked ? "true" : "" })
          }
        />
      </div>
    </div>
  );
}

function ToggleRow({
  id,
  label,
  help,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="o-toggle-row">
      <span>
        <b id={`${id}-label`}>{label}</b>
        <small id={`${id}-help`}>{help}</small>
      </span>
      <Switch
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help`}
        checked={checked}
        onCheckedChange={onChange}
      />
    </div>
  );
}
