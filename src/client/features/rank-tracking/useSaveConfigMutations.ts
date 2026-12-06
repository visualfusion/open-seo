import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import {
  createRankTrackingConfig,
  updateRankTrackingConfig,
} from "@/serverFunctions/rank-tracking";
import { getCurrentLocale, getTranslation } from "@/client/lib/i18n";
import { captureClientEvent } from "@/client/lib/posthog";
import { formatKeywordLimitMessage } from "./optic/positions";
import type {
  RankCheckScheduleTime,
  RankTrackingConfig,
} from "@/types/schemas/rank-tracking";

export type SaveConfigInput = {
  domain: string;
  devices: "both" | "desktop" | "mobile";
  serpDepth: number;
  locationCode: number;
  languageCode: string;
  targetingMode: "national" | "local";
  locationName: string | undefined;
  schedule: RankTrackingConfig["scheduleInterval"];
  scheduleTime: RankCheckScheduleTime | undefined;
  copyKeywordsFromConfigId?: string;
};

function commonFields(input: SaveConfigInput) {
  return {
    domain: input.domain,
    devices: input.devices,
    serpDepth: input.serpDepth,
    locationCode: input.locationCode,
    languageCode: input.languageCode,
    scheduleInterval: input.schedule,
    scheduleTime: input.scheduleTime,
  };
}

export function useSaveConfigMutations(input: {
  projectId: string;
  existingConfig?: RankTrackingConfig | null;
  isAddLocation?: boolean;
  onCreated: (configId: string, meta: { copiedFromSource: boolean }) => void;
  onUpdated: () => void;
}) {
  const { projectId, existingConfig, isAddLocation, onCreated, onUpdated } =
    input;

  const createMutation = useMutation({
    mutationFn: (fields: SaveConfigInput) =>
      createRankTrackingConfig({
        data: {
          projectId,
          ...commonFields(fields),
          locationName:
            fields.targetingMode === "local" ? fields.locationName : undefined,
          copyKeywordsFromConfigId: fields.copyKeywordsFromConfigId,
        },
      }),
    onSuccess: (result, fields) => {
      captureClientEvent("rank_tracking:config_create");
      const locale = getCurrentLocale();
      const copiedFromSource = Boolean(fields.copyKeywordsFromConfigId);
      if (copiedFromSource && result.copiedKeywords > 0) {
        toast.success(
          getTranslation(
            result.copiedKeywords === 1
              ? "ranks.details.location_added_with_keywords_one"
              : "ranks.details.location_added_with_keywords",
            locale,
            { count: result.copiedKeywords },
          ),
        );
      } else if (isAddLocation) {
        toast.success(getTranslation("ranks.details.location_added", locale));
      } else {
        toast.success(getTranslation("ranks.table_ext.domain_added", locale));
      }
      if (result.overLimit) {
        const { notAdded, limit } = result.overLimit;
        toast.warning(
          getTranslation(
            notAdded === 1
              ? "ranks.details.keywords_not_copied_one"
              : "ranks.details.keywords_not_copied",
            locale,
            {
              count: notAdded,
              reason: formatKeywordLimitMessage(limit, locale),
            },
          ),
        );
      }
      if (result.checkScheduledSoon) {
        toast.info(
          getTranslation("ranks.table_ext.scheduled_soon_toast", locale),
        );
      }
      onCreated(result.id, { copiedFromSource });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (fields: SaveConfigInput) =>
      updateRankTrackingConfig({
        data: {
          projectId,
          configId: existingConfig!.id,
          domain: fields.domain,
          devices: fields.devices,
          serpDepth: fields.serpDepth,
          scheduleInterval: fields.schedule,
          scheduleTime: fields.scheduleTime,
        },
      }),
    onSuccess: () => {
      captureClientEvent("rank_tracking:config_update");
      toast.success(getTranslation("ranks.table_ext.config_updated"));
      onUpdated();
    },
  });

  return { createMutation, updateMutation };
}
