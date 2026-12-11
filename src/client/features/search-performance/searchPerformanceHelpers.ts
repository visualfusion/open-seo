import {
  effectiveSearchScope,
  searchSupportsDevice,
  searchSupportsQueries,
  type SearchPerformanceSearch,
} from "@/types/schemas/search-performance";
import type { FilterInput } from "./searchPerformanceQueries";

export function buildFilterInput(search: SearchPerformanceSearch): FilterInput {
  const type = search.type ?? "web";
  const scope = effectiveSearchScope(type, search.scope);
  const hasQueries = searchSupportsQueries(type, scope);
  const device = searchSupportsDevice(type) ? search.device : undefined;
  // Only overall web queries are split, and never under a query filter.
  const brand = hasQueries && !search.queryText ? search.brand : undefined;
  return {
    searchType: type,
    searchScope: scope,
    dateRange: search.range ?? "last_28_days",
    ...(device ? { device } : {}),
    ...(search.country ? { country: search.country } : {}),
    ...(brand ? { brand } : {}),
    ...(search.pageText
      ? {
          pageFilter: {
            operator: search.pageMatch ?? "contains",
            expression: search.pageText,
          },
        }
      : {}),
    ...(search.queryText && hasQueries
      ? {
          queryFilter: {
            operator: search.queryMatch ?? "contains",
            expression: search.queryText,
          },
        }
      : {}),
  };
}

/** "acme.com" for "sc-domain:acme.com" or "https://www.acme.com/", or a
 *  formatted platform label such as "YouTube · @handle". */
export function propertyLabel(property: string) {
  return property
    .replace(/^sc-domain:/, "")
    .replace(/^sc-creator-profile:/, "")
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
}
