import {
  getCurrentLocale,
  getTranslation,
  type Locale,
} from "@/client/lib/i18n";
import { formatRelativeTime } from "@/client/lib/relative-time";
import type { ContextAuthor } from "@/types/schemas/projectContext";

const AUTHOR_LABEL_KEYS: Partial<Record<ContextAuthor, string>> = {
  user: "context.provenance.author_user",
  mcp: "context.provenance.author_mcp",
};

/** "Updated by you · 2 hours ago": who last wrote a piece of context. */
export function provenance(
  by: ContextAuthor,
  at?: string,
  locale: Locale = getCurrentLocale(),
): string {
  const authorKey = AUTHOR_LABEL_KEYS[by];
  const author = authorKey
    ? getTranslation(authorKey, locale)
    : locale === "de"
      ? "dem Agenten"
      : "the agent";
  return at
    ? getTranslation("context.provenance.updated_by", locale, {
        author,
        time: formatRelativeTime(at, locale),
      })
    : getTranslation("context.provenance.added_by", locale, { author });
}
