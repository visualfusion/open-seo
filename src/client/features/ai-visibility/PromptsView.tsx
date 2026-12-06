import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  CaretDownIcon,
  DownloadSimpleIcon,
  BracketsCurlyIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Panel } from "@/client/components/optic";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";
import { exportAiVisibilityData } from "@/serverFunctions/ai-visibility";
import { safeHttpUrl } from "@/shared/safe-url";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import type {
  AiObservationRow,
  AiPrompt,
  AiRun,
  AiTrackerState,
} from "@/shared/ai-visibility";
import type { AiTrackerPatch } from "@/types/schemas/ai-visibility";
import { ResultLegend } from "./marks";
import {
  BrandedFilter,
  PromptFilters,
  promptMatches,
  PromptTable,
} from "./PromptTable";
import { AiQueryError, aiDate } from "./shared";

/** The Prompts view of the tracking page's main panel. */
export function PromptsView({
  projectId,
  state,
  currentRun,
  results,
  collecting,
  views,
  onSetup,
  onEdit,
  onReduce,
  onReview,
  reducePending,
}: {
  projectId: string;
  state: AiTrackerState;
  currentRun: AiRun | null;
  results: {
    data: AiObservationRow[] | undefined;
    isLoading: boolean;
    isFetching: boolean;
    error: unknown;
    refetch: () => void;
  };
  collecting: boolean;
  /** The view switch, in the title's place. */
  views: ReactNode;
  onSetup: () => void;
  onEdit: (prompt: AiPrompt) => void;
  onReduce: (patch: AiTrackerPatch) => void;
  onReview: (patch: AiTrackerPatch) => void;
  reducePending: boolean;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState("");
  const [branded, setBranded] = useState<BrandedFilter>(BrandedFilter.All);
  // Archiving keeps a prompt's history for when it is added back; archived
  // prompts are not listed.
  const prompts = state.prompts.filter((prompt) => !prompt.archived);
  const shownCount = prompts.filter((prompt) =>
    promptMatches(prompt, search, branded),
  ).length;

  return (
    <Panel className="o-results av-view" labelledBy="av-view-title">
      <header className="o-res-head">
        <h2 className="o-sr" id="av-view-title">
          {t("ai_visibility.details.tracked_prompts")}
        </h2>
        {views}
        <span className="o-grow" />
        {currentRun ? (
          <ExportAnswersMenu projectId={projectId} runId={currentRun.id} />
        ) : null}
        <button
          type="button"
          className="o-btn o-btn-secondary o-sm"
          onClick={onSetup}
        >
          <PlusIcon aria-hidden />
          {t("ai_visibility.add_prompts")}
        </button>
      </header>
      <div className="av-toolbar">
        <PromptFilters
          search={search}
          onSearch={setSearch}
          branded={branded}
          onBranded={setBranded}
        />
      </div>
      {results.error ? (
        <div className="av-strip">
          <AiQueryError
            error={results.error}
            retry={results.refetch}
            retrying={results.isFetching}
          />
        </div>
      ) : null}
      <PromptTable
        projectId={projectId}
        prompts={prompts}
        topics={state.topics}
        search={search}
        branded={branded}
        engines={state.engines}
        rows={results.data}
        loading={results.isLoading}
        scheduled={Boolean(state.tracker?.enabled)}
        pending={reducePending}
        onEdit={onEdit}
        onReduce={onReduce}
        onReview={onReview}
        onClearFilters={() => {
          setSearch("");
          setBranded(BrandedFilter.All);
        }}
      />
      <footer className="o-res-foot">
        <span>
          {shownCount < prompts.length
            ? `${shownCount} ${t("ai_visibility.details.of")} `
            : ""}
          {prompts.length}{" "}
          {prompts.length === 1
            ? t("ai_visibility.details.prompt_lower")
            : t("ai_visibility.details.prompts_lower")}
          {collecting
            ? ` · ${t("ai_visibility.details.collecting_latest_answers")}`
            : currentRun
              ? ` · ${t("ai_visibility.details.answers_from_date", {
                  date: aiDate(currentRun.completedAt ?? currentRun.createdAt),
                })}`
              : null}
        </span>
        <ResultLegend />
      </footer>
    </Panel>
  );
}

/** CSV or JSON of every answer in the run, from a signed download link. */
function ExportAnswersMenu({
  projectId,
  runId,
}: {
  projectId: string;
  runId: string;
}) {
  const { t } = useLocale();
  const exportMutation = useMutation({
    mutationFn: (format: "json" | "csv") =>
      exportAiVisibilityData({
        data: { projectId, runId, branded: "all", format },
      }),
    onSuccess: (result) => {
      const url = safeHttpUrl(result.url);
      if (!url) {
        toast.error(t("ai_visibility.export_link_invalid"));
        return;
      }
      const link = document.createElement("a");
      link.href = url;
      link.download = `ai-visibility.${result.format}`;
      link.rel = "noreferrer";
      link.click();
    },
    onError: (error) => toast.error(getStandardErrorMessage(error)),
  });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={exportMutation.isPending}
        render={<button type="button" className="o-btn o-btn-secondary o-sm" />}
      >
        <DownloadSimpleIcon aria-hidden />
        <span className="o-export-label">{t("ui.export_menu.export")}</span>
        <CaretDownIcon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {t("ai_visibility.details.export_latest_answers")}
          </DropdownMenuLabel>
          <DropdownMenuItem onClick={() => exportMutation.mutate("csv")}>
            <DownloadSimpleIcon aria-hidden />
            {t("ai_visibility.details.download_csv")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => exportMutation.mutate("json")}>
            <BracketsCurlyIcon aria-hidden />
            {t("ui.details.download_json")}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
