import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Seg } from "@/client/components/optic";
import { setDistanceUnit } from "@/serverFunctions/distance-unit";
import { DistanceUnit } from "@/shared/distance-unit";
import { distanceUnitQueryOptions } from "./distanceUnitQueries";
import { Row } from "./optic/layout";
import { useLocale } from "@/client/lib/i18n";

export function DistanceUnitSetting() {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const query = useQuery(distanceUnitQueryOptions());
  const unitOptions = [
    { value: DistanceUnit.Mi, label: t("settings.distances.miles") },
    { value: DistanceUnit.Km, label: t("settings.distances.kilometers") },
  ];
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

  return (
    <Row label={t("settings.distances.label")}>
      {query.data ? (
        <Seg
          label={t("settings.details.distance_unit")}
          options={unitOptions.map((option) => ({
            ...option,
            disabled: save.isPending,
          }))}
          value={save.isPending ? save.variables : query.data}
          onChange={(unit) => {
            if (unit !== query.data) save.mutate(unit);
          }}
        />
      ) : (
        // Keeps the row's height while the saved unit loads.
        <span className="o-ghost" style={{ width: 160, height: 32 }} />
      )}
    </Row>
  );
}
