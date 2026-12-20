import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { Link } from "@tanstack/react-router";
import { PlusIcon } from "@phosphor-icons/react";
import { Btn, Panel } from "@/client/components/optic";
import {
  WebsiteCompetitorRow,
  type WebsiteCompetitor,
} from "./WebsiteCompetitorRow";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/client/components/ui/field";
import { Input } from "@/client/components/ui/input";
import { Note } from "@/client/features/settings/optic/layout";
import { useLocale } from "@/client/lib/i18n";
import type {
  SaveProjectWebsiteSetup,
  WebsiteResearch,
} from "@/types/schemas/projectWebsite";

export function WebsiteSetupReview({
  projectId,
  research,
  saving,
  error,
  onSave,
}: {
  projectId: string;
  research: WebsiteResearch;
  saving: boolean;
  error: boolean;
  onSave: (accepted: Omit<SaveProjectWebsiteSetup, "projectId">) => void;
}) {
  const { t } = useLocale();
  const [brandName, setBrandName] = useState(research.name);
  const [competitors, setCompetitors] = useState<WebsiteCompetitor[]>(
    research.competitors.map(({ name, domain, notes }) => ({
      id: uuidv4(),
      name,
      domain,
      notes,
    })),
  );
  const [editing, setEditing] = useState<string | null>(null);
  // Blank rows are dropped and a row with only a website saves under its
  // domain, but a name alone gives answers nothing to match.
  const filled = competitors.filter(
    (row) => row.name.trim() || row.domain.trim(),
  );
  const missingWebsite = filled.find((row) => !row.domain.trim());
  return (
    <Panel as="div" className="o-setup o-setup-wide">
      <form
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            name: brandName.trim(),
            domain: research.domain,
            overview: research.overview,
            suggestedTopics: research.suggestedTopics,
            suggestedKeywords: research.suggestedKeywords,
            competitors: filled.map(({ name, domain, notes }) => ({
              name: name.trim() || undefined,
              domain,
              notes,
            })),
          });
        }}
      >
        <div>
          <h1 className="o-setup-title">
            {research.preserveCompetitors
              ? t("context.website_setup.review_title_complete")
              : t("context.website_setup.review_title_competitors")}
          </h1>
          <p className="o-setup-lede">
            {t("context.website_setup.review_subtitle_before")}
            <Link to="/p/$projectId/context" params={{ projectId }}>
              {t("context.website_setup.review_subtitle_link")}
            </Link>
            {t("context.website_setup.review_subtitle_after")}
          </p>
        </div>
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          <Field>
            <FieldLabel htmlFor="setup-brand-name">
              {t("context.website_setup.brand_name")}
            </FieldLabel>
            <Input
              id="setup-brand-name"
              value={brandName}
              onChange={(event) => setBrandName(event.target.value)}
              maxLength={120}
              required
            />
            <FieldDescription>
              {t("context.website_setup.brand_name_desc")}
            </FieldDescription>
          </Field>
          {research.preserveCompetitors ? (
            <p className="o-setup-lede">
              {t("context.website_setup.preserved_competitors")}
            </p>
          ) : (
            <div className="o-setup-table">
              <table>
                <thead>
                  <tr>
                    <th>{t("context.website_setup.col_name")}</th>
                    <th>{t("context.website_setup.col_website")}</th>
                    <th>
                      <span className="sr-only">
                        {t("context.website_setup.col_actions")}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {competitors.map((competitor, index) => (
                    <WebsiteCompetitorRow
                      key={competitor.id}
                      competitor={competitor}
                      index={index}
                      editing={editing === competitor.id}
                      onChange={(changed) =>
                        setCompetitors(
                          competitors.map((row) =>
                            row.id === changed.id ? changed : row,
                          ),
                        )
                      }
                      onEdit={() =>
                        setEditing(
                          editing === competitor.id ? null : competitor.id,
                        )
                      }
                      onRemove={() =>
                        setCompetitors(
                          competitors.filter((row) => row.id !== competitor.id),
                        )
                      }
                    />
                  ))}
                  <tr>
                    <td colSpan={3} className="text-right">
                      <Btn
                        variant="quiet"
                        size="sm"
                        icon={<PlusIcon aria-hidden />}
                        disabled={competitors.length >= 100}
                        onClick={() => {
                          const id = uuidv4();
                          setCompetitors([
                            ...competitors,
                            { id, name: "", domain: "", notes: "" },
                          ]);
                          setEditing(id);
                        }}
                      >
                        {t("context.website_setup.add_competitor")}
                      </Btn>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          {error && (
            <Note tone="bad">{t("context.website_setup.save_error")}</Note>
          )}
          <div className="flex items-center justify-end gap-3">
            {missingWebsite && (
              <span className="o-setup-note">
                {t("projects.manage.website_setup_missing_domain", {
                  name: missingWebsite.name.trim(),
                })}
              </span>
            )}
            <Btn
              type="submit"
              variant="primary"
              pending={saving}
              disabled={!brandName.trim() || Boolean(missingWebsite)}
            >
              {t("context.website_setup.continue")}
            </Btn>
          </div>
        </fieldset>
      </form>
    </Panel>
  );
}
