import { useQuery } from "@tanstack/react-query";
import { SparkleIcon } from "@phosphor-icons/react";
import { Panel, PanelHead } from "@/client/components/optic";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import type { ProjectContextData } from "@/client/features/projects/project-context/shared";
import { useLocale } from "@/client/lib/i18n";
import { isDefaultProjectName } from "@/shared/ai-visibility";
import {
  PROJECT_CONTEXT_SECTION_KEYS,
  PROSE_MAX_CHARS,
  type ProjectContextSectionKey,
} from "@/types/schemas/projectContext";
import { Field, TextArea, TextInput } from "../fields";
import { provenance } from "./provenance";

/** The brand name and the four prose sections: what a draft can hold. */
export type BusinessKey = "brand" | ProjectContextSectionKey;
export type BusinessDrafts = Partial<Record<BusinessKey, string>>;

const BRAND_MAX_CHARS = 120;

const SECTION_PLACEHOLDER_KEYS: Record<ProjectContextSectionKey, string> = {
  business_overview: "context.sections.business_overview_placeholder",
  current_goal: "context.sections.current_goal_placeholder",
  positioning: "context.sections.positioning_placeholder",
  writing_preferences: "context.sections.writing_preferences_placeholder",
};

const SECTION_LABEL_KEYS: Record<ProjectContextSectionKey, string> = {
  business_overview: "context.sections.business_overview",
  current_goal: "context.sections.current_goal",
  positioning: "context.sections.positioning",
  writing_preferences: "context.sections.writing_preferences",
};

/** What is stored for each field, trimmed server-side. */
export function storedBusiness(
  context: ProjectContextData,
): Record<BusinessKey, string> {
  const stored = new Map(
    context.sections.map((section) => [section.key, section.content]),
  );
  return {
    brand: context.brandName ?? "",
    business_overview: stored.get("business_overview") ?? "",
    current_goal: stored.get("current_goal") ?? "",
    positioning: stored.get("positioning") ?? "",
    writing_preferences: stored.get("writing_preferences") ?? "",
  };
}

/**
 * The brand name and the prose an agent reads before it works. Every field is
 * always editable; edits are drafts until the dock under the page saves them,
 * so the page can be read and corrected top to bottom without a save button
 * per field.
 */
export function BusinessPanel({
  projectId,
  context,
  drafts,
  onDraft,
}: {
  projectId: string;
  context: ProjectContextData;
  drafts: BusinessDrafts;
  onDraft: (key: BusinessKey, value: string) => void;
}) {
  const { locale, t } = useLocale();
  const projects = useQuery(projectsQueryOptions());
  const project = projects.data?.find((row) => row.id === projectId);
  const usesDomain = !!project && isDefaultProjectName(project.name);
  const stored = storedBusiness(context);
  const sections = new Map(
    context.sections.map((section) => [section.key, section]),
  );
  const valueOf = (key: BusinessKey) => drafts[key] ?? stored[key];
  const unsaved = (key: BusinessKey) => valueOf(key).trim() !== stored[key];
  const nothingYet =
    !stored.brand &&
    context.missingSections.length === PROJECT_CONTEXT_SECTION_KEYS.length;
  const brand = valueOf("brand");

  return (
    <Panel className="o-cx-panel" labelledBy="cx-business-title">
      <div id="cx-business" className="o-cx-anchor" />
      <PanelHead id="cx-business-title" title={t("reports.ctx.the_business")} />
      <div className="o-cx-fields">
        {nothingYet ? (
          <div className="o-cx-notice">
            <SparkleIcon aria-hidden />
            <p>
              <b>{t("reports.ctx.nothing_written_bold")}</b>{" "}
              {t("reports.ctx.nothing_written_body")}
            </p>
          </div>
        ) : null}

        <div id="brand" className="o-cx-field">
          <Field
            id="context-brand-name"
            label={t("context.website_setup.brand_name")}
            meta={unsaved("brand") ? <Unsaved /> : null}
            hint={t("context.website_setup.brand_name_desc")}
            count={{ value: brand.length, max: BRAND_MAX_CHARS }}
          >
            <TextInput
              id="context-brand-name"
              value={brand}
              maxLength={BRAND_MAX_CHARS}
              placeholder={
                usesDomain ? (project.domain ?? "") : (project?.name ?? "")
              }
              aria-describedby="context-brand-name-hint"
              onChange={(event) => onDraft("brand", event.target.value)}
            />
          </Field>
        </div>

        {PROJECT_CONTEXT_SECTION_KEYS.map((key) => {
          const section = sections.get(key);
          const value = valueOf(key);
          return (
            <div key={key} id={key} className="o-cx-field">
              <Field
                id={`context-${key}`}
                label={t(SECTION_LABEL_KEYS[key])}
                meta={
                  unsaved(key) ? (
                    <Unsaved />
                  ) : section ? (
                    provenance(section.updatedBy, section.updatedAt, locale)
                  ) : null
                }
                count={{ value: value.length, max: PROSE_MAX_CHARS }}
              >
                <TextArea
                  id={`context-${key}`}
                  value={value}
                  rows={3}
                  maxLength={PROSE_MAX_CHARS}
                  placeholder={t(SECTION_PLACEHOLDER_KEYS[key])}
                  onChange={(event) => onDraft(key, event.target.value)}
                />
              </Field>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function Unsaved() {
  const { t } = useLocale();
  return (
    <span className="o-cx-unsaved">
      <i aria-hidden />
      {t("reports.ctx.unsaved_badge")}
    </span>
  );
}
