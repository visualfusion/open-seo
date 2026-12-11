import { useEffect, useMemo } from "react";
import { MagnifyingGlassMinusIcon } from "@phosphor-icons/react";
import { fmtInt, SectionMessage } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { useMoney } from "@/client/lib/useMoney";
import type { SavedKeywordRow, SavedKeywordTagSummary } from "@/types/keywords";
import {
  activeGroups,
  compileSavedKeywordsFilters,
  groupSummary,
  matchesSavedKeywordFilters,
  withoutGroup,
  type SavedKeywordsFilterValues,
} from "./savedKeywordsFilterTypes";

/**
 * Filters that show nothing: name the one filter whose removal brings back the
 * most keywords, once every saved keyword has loaded to count with.
 */
export function SavedKeywordsNoMatches({
  allRows,
  filters,
  selectedTagIds,
  tags,
  onNeedAllRows,
  onFiltersChange,
  onTagsChange,
  onClearAll,
}: {
  allRows: SavedKeywordRow[] | undefined;
  filters: SavedKeywordsFilterValues;
  selectedTagIds: string[];
  tags: SavedKeywordTagSummary[];
  onNeedAllRows: () => void;
  onFiltersChange: (values: SavedKeywordsFilterValues) => void;
  onTagsChange: (tagIds: string[]) => void;
  onClearAll: () => void;
}) {
  const { t } = useLocale();
  const money = useMoney();
  useEffect(onNeedAllRows, [onNeedAllRows]);
  const best = useMemo(() => {
    if (!allRows) return null;
    const count = (values: SavedKeywordsFilterValues, tagIds: string[]) => {
      const compiled = compileSavedKeywordsFilters(values, money);
      return allRows.filter((row) =>
        matchesSavedKeywordFilters(row, compiled, tagIds),
      ).length;
    };
    let found: { label: string; gain: number; remove: () => void } | null =
      null;
    for (const group of activeGroups(filters)) {
      const next = withoutGroup(filters, group);
      const gain = count(next, selectedTagIds);
      if (gain > 0 && (!found || gain > found.gain)) {
        const [name, value] = groupSummary(group, filters, money, t);
        found = {
          label: `${name} ${value}`,
          gain,
          remove: () => onFiltersChange(next),
        };
      }
    }
    if (selectedTagIds.length > 0) {
      const gain = count(filters, []);
      if (gain > 0 && (!found || gain > found.gain)) {
        const names = tags
          .filter((tag) => selectedTagIds.includes(tag.id))
          .map((tag) => tag.name);
        found = {
          label:
            names.length === 1
              ? t("saved_keywords.optic.tag_label_one", { name: names[0] })
              : t("saved_keywords.optic.tag_label_many"),
          gain,
          remove: () => onTagsChange([]),
        };
      }
    }
    return found;
  }, [
    allRows,
    filters,
    money,
    selectedTagIds,
    tags,
    onFiltersChange,
    onTagsChange,
    t,
  ]);

  return (
    <SectionMessage
      icon={MagnifyingGlassMinusIcon}
      title={t("keywords.optic.no_matches_title")}
      divider
      actions={
        <>
          {best ? (
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              onClick={best.remove}
            >
              {t("saved_keywords.details.remove_value", { v1: best.label })}
            </button>
          ) : null}
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm"
            onClick={onClearAll}
          >
            {t("keywords.optic.clear_all_filters")}
          </button>
        </>
      }
    >
      {best
        ? best.gain === 1
          ? t("saved_keywords.optic.remove_brings_back_one", {
              label: best.label,
            })
          : t("saved_keywords.optic.remove_brings_back_many", {
              label: best.label,
              count: fmtInt(best.gain),
            })
        : t("saved_keywords.optic.no_matches_desc")}
    </SectionMessage>
  );
}
