import { Spinner } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";

/**
 * Space under a long form for its save bar. It opens while there are unsaved
 * edits, so the bar is always in reach and never covers a field, and takes no
 * room otherwise. The same dock and bar as the selection dock.
 */
export function SaveDock({
  count,
  pending,
  onSave,
  onDiscard,
}: {
  /** Fields with unsaved edits. */
  count: number;
  pending: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const { t } = useLocale();
  const open = count > 0 || pending;
  return (
    <div className="o-dock" data-selecting={open ? "" : undefined}>
      <div
        className="o-selbar o-lens o-thick o-cast o-cx-savebar"
        data-glass="bar"
        data-off={open ? undefined : ""}
        role="toolbar"
        aria-label={t("reports.unsaved_changes")}
        aria-hidden={open ? undefined : true}
      >
        <span className="o-count" aria-live="polite">
          <i className="o-cx-dot" aria-hidden />
          <span>
            {pending ? (
              t("reports.ctx.saving")
            ) : (
              <>
                <b>{count}</b>{" "}
                {t(
                  count === 1
                    ? "reports.ctx.unsaved_change_one"
                    : "reports.ctx.unsaved_change_many",
                )}
              </>
            )}
          </span>
        </span>
        <span className="o-bar-sep" aria-hidden />
        <button
          type="button"
          className="o-btn o-btn-quiet"
          disabled={pending}
          tabIndex={open ? undefined : -1}
          onClick={onDiscard}
        >
          {t("reports.ctx.discard")}
        </button>
        <button
          type="button"
          className="o-btn o-btn-primary"
          disabled={pending}
          tabIndex={open ? undefined : -1}
          title={t("reports.ctx.save_shortcut_title")}
          onClick={onSave}
        >
          {pending ? <Spinner size="xs" /> : null}
          {t("context.save_changes")}
        </button>
      </div>
    </div>
  );
}
