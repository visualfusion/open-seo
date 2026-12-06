import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useLocale } from "@/client/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/client/components/ui/dialog";
import { fmtInt, Spinner, Switch } from "@/client/components/optic";
import {
  refreshSavedKeywordMetrics,
  saveKeywords,
} from "@/serverFunctions/keywords";

/** saveKeywords takes at most this many keywords per call. */
const SAVE_CHUNK_SIZE = 500;

/** Most keywords one import takes; stats for them are fetched in one call. */
const MAX_IMPORT_KEYWORDS = 2000;

/**
 * One keyword per line. A pasted CSV keeps its first column, and a header
 * named "keyword" is skipped.
 */
function parseKeywordList(text: string): string[] {
  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const keyword = (line.split(/[,\t]/)[0] ?? "")
      .trim()
      .replace(/^"(.*)"$/, "$1")
      .trim();
    const key = keyword.toLocaleLowerCase();
    if (!keyword || key === "keyword" || key === "keywords" || seen.has(key))
      continue;
    seen.add(key);
    keywords.push(keyword);
  }
  return keywords;
}

/** Paste a list of keywords into this project's saved keywords. */
export function ImportKeywordsDialog({
  projectId,
  onClose,
}: {
  projectId: string;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [tag, setTag] = useState("");
  const [fetchStats, setFetchStats] = useState(true);
  const listId = useId();
  const tagId = useId();
  const statsId = useId();
  const statsNoteId = useId();

  const importMutation = useMutation({
    mutationFn: async (input: {
      keywords: string[];
      tag: string | null;
      fetchStats: boolean;
    }) => {
      const savedKeywordIds: string[] = [];
      for (let i = 0; i < input.keywords.length; i += SAVE_CHUNK_SIZE) {
        const result = await saveKeywords({
          data: {
            projectId,
            keywords: input.keywords.slice(i, i + SAVE_CHUNK_SIZE),
            tags: input.tag ? [input.tag] : undefined,
          },
        });
        savedKeywordIds.push(...result.savedKeywordIds);
      }
      if (input.fetchStats && savedKeywordIds.length > 0) {
        await refreshSavedKeywordMetrics({
          data: { projectId, savedKeywordIds },
        });
      }
      return savedKeywordIds.length;
    },
    onSuccess: (count) => {
      onClose();
      toast.success(
        count === 1
          ? t("saved_keywords.optic.imported_one")
          : t("saved_keywords.optic.imported_many", { count }),
      );
    },
    // Saved chunks stay saved when a later step fails, so refresh either way.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["savedKeywords", projectId] }),
  });
  const pending = importMutation.isPending;

  const keywords = parseKeywordList(text);
  const tooMany = keywords.length > MAX_IMPORT_KEYWORDS;
  const canImport = !pending && keywords.length > 0 && !tooMany;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent
        className="o-area-saved-keywords o-sk-dialog gap-0 p-0 sm:max-w-lg"
        showCloseButton={false}
      >
        <div className="o-sk-dialog-head">
          <DialogTitle className="o-sk-dialog-title">
            {t("saved_keywords.optic.import_title")}
          </DialogTitle>
          <DialogDescription className="o-dialog-body">
            {t("saved_keywords.optic.import_desc")}
          </DialogDescription>
        </div>
        <div className="o-sk-form">
          <div className="o-sk-form-field">
            <label className="o-sk-label" htmlFor={listId}>
              {t("keywords.search_bar.aria_label")}
            </label>
            <textarea
              id={listId}
              className="o-sk-textarea"
              rows={8}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t("saved_keywords.optic.import_placeholder")}
            />
            <p
              className={tooMany ? "o-sk-field-hint o-bad" : "o-sk-field-hint"}
              aria-live="polite"
            >
              {tooMany
                ? t("saved_keywords.optic.import_too_many", {
                    count: fmtInt(keywords.length),
                    max: fmtInt(MAX_IMPORT_KEYWORDS),
                  })
                : keywords.length === 0
                  ? t("saved_keywords.optic.import_hint")
                  : keywords.length === 1
                    ? t("saved_keywords.optic.to_import_one")
                    : t("saved_keywords.optic.to_import_many", {
                        count: fmtInt(keywords.length),
                      })}
            </p>
          </div>
          <div className="o-sk-form-field">
            <label className="o-sk-label" htmlFor={tagId}>
              {t("saved_keywords.optic.tag_label")}{" "}
              <span className="o-sk-optional">
                {t("saved_keywords.optic.optional")}
              </span>
            </label>
            <span className="o-field">
              <input
                id={tagId}
                value={tag}
                maxLength={64}
                onChange={(event) => setTag(event.target.value)}
                placeholder={t("saved_keywords.optic.tag_placeholder")}
              />
            </span>
          </div>
          <div className="o-toggle-row o-sk-toggle">
            <label htmlFor={statsId}>
              <b>{t("saved_keywords.optic.fetch_stats_label")}</b>
              <small id={statsNoteId}>
                {fetchStats
                  ? t("saved_keywords.optic.fetch_stats_on")
                  : t("saved_keywords.optic.fetch_stats_off")}
              </small>
            </label>
            <Switch
              id={statsId}
              checked={fetchStats}
              onCheckedChange={setFetchStats}
              aria-describedby={statsNoteId}
            />
          </div>
        </div>
        <div className="o-dialog-actions o-sk-dialog-foot">
          <button
            type="button"
            className="o-btn o-btn-quiet"
            disabled={pending}
            onClick={onClose}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="o-btn o-btn-primary"
            disabled={!canImport}
            onClick={() =>
              importMutation.mutate({
                keywords,
                tag: tag.trim() || null,
                fetchStats,
              })
            }
          >
            {pending ? <Spinner size="xs" /> : null}
            {pending
              ? t("saved_keywords.optic.importing")
              : keywords.length > 0 && !tooMany
                ? keywords.length === 1
                  ? t("saved_keywords.optic.import_btn_one")
                  : t("saved_keywords.optic.import_btn_many", {
                      count: fmtInt(keywords.length),
                    })
                : t("saved_keywords.optic.import_button")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
