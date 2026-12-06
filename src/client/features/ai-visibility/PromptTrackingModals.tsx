import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ProjectMarket } from "@/client/features/projects/types";
import { useLocale } from "@/client/lib/i18n";
import type { AiPrompt, AiRun, AiTrackerState } from "@/shared/ai-visibility";
import type { AiTrackerPatch } from "@/types/schemas/ai-visibility";
import { TrackerEditor, TrackerEditorMode } from "./TrackerEditor";
import { TrackingCostReview } from "./TrackingCostReview";
import { PromptEditor, TrackerPatchReview } from "./TrackerPatchReview";
import { aiVisibilityKey } from "./shared";

export function PromptTrackingModals({
  projectId,
  state,
  defaultMarket,
  tracker,
  schedule,
  editorMode,
  setEditorMode,
  managingTracking,
  setManagingTracking,
  costMode,
  setCostMode,
  editingPrompt,
  setEditingPrompt,
  change,
  setChange,
  reducePending,
  onReduceMove,
  onSaved,
  onSelectRun,
}: {
  projectId: string;
  state: AiTrackerState;
  defaultMarket: ProjectMarket;
  tracker: AiTrackerState["tracker"];
  schedule: ReactNode;
  editorMode: TrackerEditorMode | null;
  setEditorMode: (mode: TrackerEditorMode | null) => void;
  managingTracking: boolean;
  setManagingTracking: (open: boolean) => void;
  costMode: "check" | "schedule" | null;
  setCostMode: (mode: "check" | "schedule" | null) => void;
  editingPrompt: AiPrompt | null;
  setEditingPrompt: (prompt: AiPrompt | null) => void;
  change: AiTrackerPatch | null;
  setChange: (patch: AiTrackerPatch | null) => void;
  reducePending: boolean;
  onReduceMove: (patch: AiTrackerPatch) => void;
  onSaved: (next: AiTrackerState, run?: AiRun, closeEditor?: boolean) => void;
  onSelectRun: (run: AiRun | null) => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();

  return (
    <>
      {editorMode && (
        <TrackerEditor
          projectId={projectId}
          state={state}
          defaultMarket={defaultMarket}
          mode={editorMode}
          open={!managingTracking}
          schedule={schedule}
          onManageTracking={() => setManagingTracking(true)}
          onClose={() => setEditorMode(null)}
          onSaved={onSaved}
        />
      )}
      {managingTracking && (
        <TrackerEditor
          projectId={projectId}
          state={state}
          defaultMarket={defaultMarket}
          mode={TrackerEditorMode.Settings}
          schedule={schedule}
          onClose={() => setManagingTracking(false)}
          onSaved={(next, run) => {
            onSaved(next, run, false);
            setManagingTracking(false);
          }}
        />
      )}
      {costMode && tracker && (
        <TrackingCostReview
          projectId={projectId}
          tracker={tracker}
          mode={costMode}
          onClose={() => setCostMode(null)}
          onStarted={(run) => {
            setCostMode(null);
            onSelectRun(run);
            void queryClient.invalidateQueries({
              queryKey: aiVisibilityKey(projectId),
            });
            toast.success(
              run
                ? t("ai_visibility.run_started")
                : tracker.enabled
                  ? t("ai_visibility.tracking_schedule_saved")
                  : t("ai_visibility.tracking_scheduled"),
            );
          }}
        />
      )}
      {editingPrompt && (
        <PromptEditor
          prompt={editingPrompt}
          state={state}
          pending={reducePending}
          onClose={() => setEditingPrompt(null)}
          onReview={(patch) => {
            setEditingPrompt(null);
            setChange(patch);
          }}
          onMove={onReduceMove}
        />
      )}
      {change && (
        <TrackerPatchReview
          projectId={projectId}
          state={state}
          patch={change}
          onClose={() => setChange(null)}
          onSaved={onSaved}
        />
      )}
    </>
  );
}
