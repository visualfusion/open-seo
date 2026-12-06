import type { CsvValue } from "@/client/lib/csv";
import { getTranslation, type Locale } from "@/client/lib/i18n";
import type { CategoryTab, LighthouseIssue } from "./types";

function issueHeaders(locale?: Locale): string[] {
  return [
    getTranslation("lighthouse.details.export_headers.category", locale),
    getTranslation("lighthouse.details.export_headers.severity", locale),
    getTranslation("lighthouse.details.export_headers.score", locale),
    getTranslation("lighthouse.details.export_headers.title", locale),
    getTranslation("lighthouse.details.export_headers.display_value", locale),
    getTranslation("lighthouse.details.export_headers.description", locale),
    getTranslation("lighthouse.details.export_headers.impact_ms", locale),
    getTranslation("lighthouse.details.export_headers.impact_bytes", locale),
    getTranslation("lighthouse.details.export_headers.affected_items", locale),
  ];
}

function issuesToRows(issues: LighthouseIssue[]): CsvValue[][] {
  return issues.map((issue) => [
    issue.category,
    issue.severity,
    issue.score ?? "",
    issue.title,
    issue.displayValue ?? "",
    issue.description ?? "",
    issue.impactMs ?? "",
    issue.impactBytes ?? "",
    issue.items.length,
  ]);
}

export function issuesToTable(issues: LighthouseIssue[], locale?: Locale) {
  return { headers: issueHeaders(locale), rows: issuesToRows(issues) };
}

export function categoryLabel(category: CategoryTab, locale?: Locale) {
  if (category === "best-practices")
    return getTranslation("lighthouse.details.best_practices", locale);
  if (category === "all") return getTranslation("common.all", locale);
  if (category === "seo") return getTranslation("audit.filters.seo", locale);
  if (category === "performance")
    return getTranslation("lighthouse.details.performance", locale);
  if (category === "accessibility")
    return getTranslation("lighthouse.details.accessibility", locale);
  return category;
}
