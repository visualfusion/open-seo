import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { getTranslation } from "@/client/lib/i18n";
import { safeHttpUrl } from "@/shared/safe-url";
import {
  DEFAULT_BACKLINKS_SPAM_THRESHOLD,
  type BacklinksTab,
} from "@/types/schemas/backlinks";

export function getAuthorityHelp(
  t: (key: string) => string = (key) => getTranslation(key),
) {
  return t("backlinks.optic.authority_help");
}

export function getSpamHelp(
  t: (key: string, params?: Record<string, string | number>) => string = (
    key,
    params,
  ) => getTranslation(key, undefined, params),
) {
  return t("backlinks.optic.spam_help", {
    threshold: DEFAULT_BACKLINKS_SPAM_THRESHOLD,
  });
}

/** What one row of each view is, for counts, exports and messages. */
const ROW_NOUN_KEYS: Record<
  BacklinksTab | "allLinks",
  { one: string; many: string }
> = {
  backlinks: {
    one: "backlinks.optic.noun_linking_domain_one",
    many: "backlinks.optic.noun_linking_domain_many",
  },
  allLinks: {
    one: "backlinks.optic.noun_link_one",
    many: "backlinks.optic.noun_link_many",
  },
  domains: {
    one: "backlinks.optic.noun_referring_domain_one",
    many: "backlinks.optic.noun_referring_domain_many",
  },
  pages: {
    one: "backlinks.optic.noun_page_one",
    many: "backlinks.optic.noun_page_many",
  },
};

export function rowNoun(
  tab: BacklinksTab,
  allLinks: boolean,
  t: (key: string) => string = (key) => getTranslation(key),
) {
  const keys =
    ROW_NOUN_KEYS[tab === "backlinks" && allLinks ? "allLinks" : tab];
  return { one: t(keys.one), many: t(keys.many) };
}

export function plural(count: number, noun: { one: string; many: string }) {
  return count === 1 ? noun.one : noun.many;
}

/** A quiet row button that opens a page from the provider's data, http(s) only. */
export function OpenLink({
  url,
  label,
}: {
  url: string | null;
  label: string;
}) {
  const safe = url ? safeHttpUrl(url) : null;
  if (!safe) return null;
  return (
    <a
      className="o-btn o-btn-quiet o-sm o-icon-btn"
      href={safe}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
      tabIndex={-1}
    >
      <ArrowSquareOutIcon aria-hidden />
    </a>
  );
}
