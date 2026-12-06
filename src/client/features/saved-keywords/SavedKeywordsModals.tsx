import { WarningIcon } from "@phosphor-icons/react";
import { ConfirmAction, fmtInt } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import type { TagColorKey } from "@/shared/tag-colors";
import type { SavedKeywordRow, SavedKeywordTagSummary } from "@/types/keywords";
import { ImportKeywordsDialog } from "./ImportKeywordsDialog";
import { SavedKeywordsBulkTagsModal } from "./SavedKeywordsBulkTagsModal";
import { TagManagerDialog } from "./TagManagerDialog";

export type SavedKeywordsOpenDialog =
  | "import"
  | "tag"
  | "delete"
  | "manage"
  | null;

/** Confirms deleting the selected keywords; a failure shows inside it. */
export function DeleteSavedKeywordsModal({
  selectedCount,
  isPending,
  error,
  onClose,
  onConfirm,
}: {
  selectedCount: number;
  isPending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useLocale();
  const formattedCount = fmtInt(selectedCount);
  return (
    <ConfirmAction
      title={
        selectedCount === 1
          ? t("saved_keywords.details.delete_title_one")
          : t("saved_keywords.details.delete_title_many", {
              count: formattedCount,
            })
      }
      confirmLabel={
        selectedCount === 1
          ? t("saved_keywords.details.delete_confirm_one")
          : t("saved_keywords.details.delete_confirm_many", {
              count: formattedCount,
            })
      }
      pending={isPending}
      onClose={onClose}
      onConfirm={onConfirm}
      extra={
        error ? (
          <div className="o-error-strip" role="alert">
            <WarningIcon aria-hidden />
            <span>{error}</span>
          </div>
        ) : null
      }
    >
      {selectedCount === 1
        ? t("saved_keywords.details.delete_body_one")
        : t("saved_keywords.details.delete_body_many")}
    </ConfirmAction>
  );
}

export function SavedKeywordsDialogs({
  dialog,
  projectId,
  tags,
  selectedRows,
  selectedIds,
  removePending,
  removeError,
  tagPending,
  busyTagIds,
  onClose,
  onConfirmDelete,
  onApplyTags,
  onUpdateTag,
  onDeleteTag,
}: {
  dialog: SavedKeywordsOpenDialog;
  projectId: string;
  tags: SavedKeywordTagSummary[];
  selectedRows: SavedKeywordRow[];
  selectedIds: string[];
  removePending: boolean;
  removeError: string | null;
  tagPending: boolean;
  busyTagIds: Set<string>;
  onClose: () => void;
  onConfirmDelete: () => void;
  onApplyTags: (input: { addTags?: string[]; removeTagIds?: string[] }) => void;
  onUpdateTag: (input: {
    tagId: string;
    name?: string;
    color?: TagColorKey | null;
  }) => void;
  onDeleteTag: (tagId: string) => void;
}) {
  if (dialog === "import") {
    return <ImportKeywordsDialog projectId={projectId} onClose={onClose} />;
  }
  if (dialog === "delete") {
    return (
      <DeleteSavedKeywordsModal
        selectedCount={selectedIds.length}
        isPending={removePending}
        error={removeError}
        onClose={onClose}
        onConfirm={onConfirmDelete}
      />
    );
  }
  if (dialog === "tag") {
    return (
      <SavedKeywordsBulkTagsModal
        availableTags={tags}
        selectedRows={selectedRows}
        isPending={tagPending}
        onClose={onClose}
        onApply={onApplyTags}
      />
    );
  }
  if (dialog === "manage") {
    return (
      <TagManagerDialog
        tags={tags}
        busyTagIds={busyTagIds}
        onUpdateTag={onUpdateTag}
        onDeleteTag={onDeleteTag}
        onClose={onClose}
      />
    );
  }
  return null;
}
