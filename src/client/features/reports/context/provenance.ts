import {
  getCurrentLocale,
  getTranslation,
  type Locale,
} from "@/client/lib/i18n";
import { formatRelativeTime } from "@/client/lib/relative-time";
import type { ContextAuthor } from "@/types/schemas/projectContext";

const AUTHOR_LABEL_KEYS: Record<ContextAuthor, string> = {
  user: "context.provenance.author_user",
  sam: "context.provenance.author_sam",
  mcp: "context.provenance.author_mcp",
};

/** "Updated by SAM · 2 hours ago": who last wrote a piece of context. */
export function provenance(
  by: ContextAuthor,
  at?: string,
  locale: Locale = getCurrentLocale(),
): string {
  const author = getTranslation(AUTHOR_LABEL_KEYS[by], locale);
  return at
    ? getTranslation("context.provenance.updated_by", locale, {
        author,
        time: formatRelativeTime(at, locale),
      })
    : getTranslation("context.provenance.added_by", locale, { author });
}
