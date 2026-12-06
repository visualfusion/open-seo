import { entries } from "remeda";
import { getTranslation } from "@/client/lib/i18n";
import { type DistanceUnit, formatDistance } from "@/shared/distance-unit";

// Grid size and spacing as the area a customer would recognize. The width is
// (gridSize - 1) × spacing, and each point is one paid search per keyword.
export const LOCAL_AREAS = {
  neighborhood: {
    nameKey: "local_seo.area_name_neighborhood",
    gridSize: 3,
    spacingKm: 1,
  },
  town: { nameKey: "local_seo.area_name_town", gridSize: 3, spacingKm: 2 },
  city: { nameKey: "local_seo.area_name_city", gridSize: 5, spacingKm: 2 },
  metro: { nameKey: "local_seo.area_name_metro", gridSize: 5, spacingKm: 5 },
} as const;
export type LocalArea = keyof typeof LOCAL_AREAS;

export function isLocalArea(value: unknown): value is LocalArea {
  return typeof value === "string" && Object.hasOwn(LOCAL_AREAS, value);
}

/** Picker options, e.g. Town: "4 km wide", 9 points. */
export function localAreaOptions(
  unit: DistanceUnit,
  t: (key: string, params?: Record<string, string | number>) => string = (
    key,
    params,
  ) => getTranslation(key, undefined, params),
) {
  return entries(LOCAL_AREAS).map(([value, area]) => ({
    value,
    name: t(area.nameKey),
    gridSize: area.gridSize,
    width: t("local_seo.area_width_wide", {
      distance: formatDistance((area.gridSize - 1) * area.spacingKm, unit),
    }),
    points: area.gridSize * area.gridSize,
  }));
}

export function formatLocalAreaLabel(
  grid: { gridSize: number; spacingKm: number },
  unit: DistanceUnit,
  t: (key: string, params?: Record<string, string | number>) => string = (
    key,
    params,
  ) => getTranslation(key, undefined, params),
) {
  return t("local_seo.area_label", {
    points: grid.gridSize * grid.gridSize,
    distance: formatDistance((grid.gridSize - 1) * grid.spacingKm, unit),
  });
}

/** The area a tracker's grid matches, or null for a grid saved before areas
 *  replaced free-form grid settings. */
export function localAreaOf(grid: { gridSize: number; spacingKm: number }) {
  return (
    entries(LOCAL_AREAS).find(
      ([, area]) =>
        area.gridSize === grid.gridSize && area.spacingKm === grid.spacingKm,
    )?.[0] ?? null
  );
}
