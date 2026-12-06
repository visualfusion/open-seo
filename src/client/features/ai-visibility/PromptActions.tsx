import {
  ArchiveIcon,
  DotsThreeIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
} from "@phosphor-icons/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";
import { useLocale } from "@/client/lib/i18n";

/** The menu at the end of a prompt or topic row in the tracked prompts table. */
export function PromptActionsMenu({
  label,
  kind,
  paused,
  scheduled,
  pending,
  onEdit,
  onTogglePause,
  onArchive,
}: {
  label: string;
  kind: "prompt" | "topic";
  paused: boolean;
  /** Pausing only skips scheduled runs, so it needs a schedule. */
  scheduled: boolean;
  pending: boolean;
  onEdit?: () => void;
  onTogglePause: () => void;
  onArchive: () => void;
}) {
  const { t } = useLocale();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm o-icon-btn"
            aria-label={label}
          />
        }
      >
        <DotsThreeIcon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        {onEdit && (
          <DropdownMenuItem onClick={onEdit}>
            <PencilSimpleIcon />
            {kind === "topic"
              ? t("ai_visibility.topic_rename")
              : t("ai_visibility.prompt_edit")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          disabled={pending || (!paused && !scheduled)}
          onClick={onTogglePause}
        >
          {paused ? <PlayIcon /> : <PauseIcon />}
          {paused
            ? kind === "topic"
              ? t("ai_visibility.topic_resume")
              : t("ai_visibility.prompt_resume")
            : kind === "topic"
              ? t("ai_visibility.topic_pause")
              : t("ai_visibility.prompt_pause")}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          disabled={pending}
          onClick={onArchive}
        >
          <ArchiveIcon />
          {kind === "topic"
            ? t("ai_visibility.topic_archive")
            : t("ai_visibility.prompt_archive")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
