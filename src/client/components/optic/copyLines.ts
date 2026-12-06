import { toast } from "sonner";
import { copyText } from "@/client/lib/clipboard";
import { getTranslation } from "@/client/lib/i18n";

/**
 * Copies one item per line and confirms with a toast: the item itself when
 * there is one, else the count ("Copied 12 keywords").
 */
export async function copyLines(
  lines: string[],
  noun: { one: string; many: string } = {
    one: getTranslation("ui.details.keyword"),
    many: getTranslation("ui.details.keywords"),
  },
) {
  try {
    await copyText(lines.join("\n"));
    toast.success(
      lines.length === 1
        ? getTranslation("ui.details.copied_value", undefined, {
            v1: lines[0],
          })
        : getTranslation("ui.details.copied_count_noun", undefined, {
            count: lines.length,
            noun: noun.many,
          }),
    );
  } catch {
    toast.error(getTranslation("ui.details.couldn_t_copy_to_clipboard"));
  }
}
