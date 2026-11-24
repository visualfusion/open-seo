import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SegmentedToggle } from "@/client/components/SegmentedToggle";
import { useLocale } from "@/client/lib/i18n";
import { setDistanceUnit } from "@/serverFunctions/distance-unit";
import { DistanceUnit } from "@/shared/distance-unit";
import { distanceUnitQueryOptions } from "./distanceUnitQueries";

export function DistanceUnitSetting() {
  const { t } = useLocale();
  const unitOptions = [
    { value: DistanceUnit.Mi, icon: null, label: t("settings.distances.miles") },
    {
      value: DistanceUnit.Km,
      icon: null,
      label: t("settings.distances.kilometers"),
    },
  ];
  const queryClient = useQueryClient();
  const query = useQuery(distanceUnitQueryOptions());
  const save = useMutation({
    mutationFn: (unit: DistanceUnit) => setDistanceUnit({ data: { unit } }),
    onSuccess: (_, unit) => {
      queryClient.setQueryData(distanceUnitQueryOptions().queryKey, unit);
      toast.success(
        unit === DistanceUnit.Mi
          ? t("settings.distances.toast_miles")
          : t("settings.distances.toast_km"),
      );
    },
    onError: () => toast.error(t("settings.distances.save_error")),
  });
  if (!query.data) return null;

  return (
    <div className="flex items-center justify-between gap-6">
      <span className="text-sm">{t("settings.distances.label")}</span>
      <SegmentedToggle
        showLabels
        items={unitOptions}
        value={save.isPending ? save.variables : query.data}
        disabled={save.isPending}
        onChange={(unit) => save.mutate(unit)}
      />
    </div>
  );
}
