import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  WarningIcon,
  LayoutIcon,
  PlusIcon,
  ArrowClockwiseIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  ConfirmAction,
  PageFrame,
  PageHead,
  Panel,
  PanelHead,
  SectionMessage,
  Spinner,
} from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { captureClientEvent } from "@/client/lib/posthog";
import { formatRelativeTime } from "@/client/lib/relative-time";
import {
  deleteReportTemplate,
  listReportTemplates,
} from "@/serverFunctions/reportTemplates";
import {
  REPORT_TEMPLATE_MAX_PER_PROJECT,
  type ReportTemplate,
} from "@/types/schemas/report-templates";
import { ReportsCrumb } from "./parts";
import { reportsQueryKey, reportTemplatesQueryKey } from "./shared";
import { TemplateEditor } from "./TemplateEditor";

/** The editor's target: a template id, or "new" for a template not saved yet. */
export type TemplateSelection = string;

/**
 * The template builder: the project's templates on the left, the one being
 * written on the right, with room for a full brief. Selection lives in the
 * URL, so a refresh or a pasted link opens the same template.
 */
export function TemplatesPage({
  projectId,
  selected,
  onSelect,
}: {
  projectId: string;
  selected: TemplateSelection | undefined;
  onSelect: (selection: TemplateSelection | undefined) => void;
}) {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const [dirty, setDirty] = useState(false);
  // A pick made while the editor holds unsaved changes waits for a confirm.
  const [pendingPick, setPendingPick] = useState<TemplateSelection | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<ReportTemplate | null>(
    null,
  );

  const templatesQuery = useQuery({
    queryKey: reportTemplatesQueryKey(projectId),
    queryFn: () => listReportTemplates({ data: { projectId } }),
    staleTime: 0,
  });

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: reportTemplatesQueryKey(projectId),
      }),
      // The reports list renders the template name in its Type column.
      queryClient.invalidateQueries({ queryKey: reportsQueryKey(projectId) }),
    ]);

  const deleteMutation = useMutation({
    mutationFn: (templateId: string) =>
      deleteReportTemplate({ data: { projectId, templateId } }),
    onSuccess: async (_result, templateId) => {
      captureClientEvent("report_template:deleted", {
        project_id: projectId,
        template_id: templateId,
      });
      toast.success(t("reports.template_deleted_toast"));
      setPendingDelete(null);
      setDirty(false);
      await invalidate();
      onSelect(undefined);
    },
  });

  const templates = templatesQuery.data?.templates;
  // An unknown id (deleted elsewhere, or a stale link) falls back to the first.
  const active: TemplateSelection | null = !templates
    ? null
    : selected === "new"
      ? "new"
      : (templates.find((template) => template.id === selected)?.id ??
        templates[0]?.id ??
        "new");
  const activeTemplate = templates?.find((template) => template.id === active);
  const atCap = (templates?.length ?? 0) >= REPORT_TEMPLATE_MAX_PER_PROJECT;

  const pick = (selection: TemplateSelection) => {
    if (selection === active) return;
    if (dirty) setPendingPick(selection);
    else onSelect(selection);
  };

  let body;
  if (templatesQuery.isPending) {
    body = <TemplatesLoading />;
  } else if (!templates || active === null) {
    body = (
      <Panel>
        <SectionMessage
          icon={WarningIcon}
          tone="bad"
          title={t("reports.couldnt_load_templates")}
          actions={
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              disabled={templatesQuery.isFetching}
              onClick={() => void templatesQuery.refetch()}
            >
              {templatesQuery.isFetching ? (
                <Spinner size="xs" />
              ) : (
                <ArrowClockwiseIcon aria-hidden />
              )}
              {t("ui.error_boundary.try_again")}
            </button>
          }
        >
          {getStandardErrorMessage(
            templatesQuery.error,
            t("ui.error_boundary.title"),
          )}
        </SectionMessage>
      </Panel>
    );
  } else {
    body = (
      <div className="o-tp">
        <Panel className="o-tp-list" labelledBy="tp-list-title">
          <PanelHead
            id="tp-list-title"
            title={t("reports.templates")}
            count={
              templates.length > 0
                ? t("reports.x_of_y", {
                    shown: templates.length,
                    total: REPORT_TEMPLATE_MAX_PER_PROJECT,
                  })
                : null
            }
          />
          {templates.length === 0 ? (
            <div className="o-tp-intro">
              <span className="o-tp-intro-ic">
                <LayoutIcon aria-hidden />
              </span>
              <h3>{t("reports.empty_templates_title")}</h3>
              <p>{t("reports.empty_templates_optic_desc")}</p>
            </div>
          ) : (
            <ul className="o-tp-items" aria-label={t("reports.templates")}>
              {templates.map((template) => (
                <li key={template.id}>
                  <button
                    type="button"
                    className="o-tp-item"
                    aria-current={template.id === active ? "true" : undefined}
                    onClick={() => pick(template.id)}
                  >
                    <i className="o-row-lens" aria-hidden />
                    <b>{template.name}</b>
                    <span>{template.description}</span>
                    <small>
                      {t("reports.updated_relative", {
                        time: formatRelativeTime(template.updatedAt, locale),
                      })}
                    </small>
                  </button>
                </li>
              ))}
              {active === "new" ? (
                <li>
                  <span className="o-tp-item o-tp-draft" aria-current="true">
                    <i className="o-row-lens" aria-hidden />
                    <b>{t("reports.new_template")}</b>
                    <span>{t("reports.not_saved_yet")}</span>
                  </span>
                </li>
              ) : null}
            </ul>
          )}
          <p className="o-tp-note">{t("reports.templates_footer_note")}</p>
        </Panel>

        <TemplateEditor
          key={active}
          projectId={projectId}
          template={activeTemplate}
          otherNames={templates
            .filter((template) => template.id !== active)
            .map((template) => template.name)}
          onDirtyChange={setDirty}
          onSaved={async (templateId) => {
            setDirty(false);
            await invalidate();
            onSelect(templateId);
          }}
          onCancelNew={
            templates.length > 0 ? () => onSelect(undefined) : undefined
          }
          onDelete={
            activeTemplate ? () => setPendingDelete(activeTemplate) : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="o-area-reports">
      <PageFrame
        head={
          <PageHead
            parent={<ReportsCrumb projectId={projectId} />}
            title={t("reports.templates_title")}
            actions={
              <div className="o-rd-actions">
                <button
                  type="button"
                  className="o-btn o-btn-secondary"
                  disabled={!templates || atCap || active === "new"}
                  title={
                    atCap
                      ? t("reports.templates_cap_tooltip", {
                          max: REPORT_TEMPLATE_MAX_PER_PROJECT,
                        })
                      : undefined
                  }
                  onClick={() => pick("new")}
                >
                  <PlusIcon aria-hidden />
                  {t("reports.new_template")}
                </button>
              </div>
            }
          />
        }
      >
        {body}
      </PageFrame>

      {pendingPick !== null ? (
        <ConfirmAction
          title={t("reports.discard_confirm_title")}
          confirmLabel={t("reports.discard_changes")}
          onClose={() => setPendingPick(null)}
          onConfirm={() => {
            setDirty(false);
            onSelect(pendingPick);
            setPendingPick(null);
          }}
        />
      ) : null}

      {pendingDelete ? (
        <ConfirmAction
          title={t("reports.delete_template_confirm_title", {
            name: pendingDelete.name,
          })}
          confirmLabel={t("reports.delete_template")}
          pending={deleteMutation.isPending}
          onClose={() => setPendingDelete(null)}
          onConfirm={() => deleteMutation.mutate(pendingDelete.id)}
        >
          {t("reports.delete_template_optic_desc")}
        </ConfirmAction>
      ) : null}
    </div>
  );
}

function TemplatesLoading() {
  const { t } = useLocale();
  return (
    <div className="o-tp" aria-busy>
      <Panel className="o-tp-list">
        <PanelHead title={t("reports.templates")} />
        <div className="o-tp-items" aria-hidden>
          {[64, 48].map((width, index) => (
            <div key={index} className={cn("o-tp-item", "o-tp-ghost")}>
              <span className="o-ghost" style={{ width: `${width}%` }} />
              <span className="o-ghost" style={{ width: "88%" }} />
              <span className="o-ghost" style={{ width: 80, height: 6 }} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel className="o-tp-editor">
        <PanelHead
          title={<span className="o-ghost" style={{ width: 180 }} />}
        />
        <div className="o-tp-fields" aria-hidden>
          {[40, 40, 280].map((height, index) => (
            <div key={index} className="o-fld">
              <span className="o-ghost" style={{ width: 90 }} />
              <span
                className="o-ghost"
                style={{ height, marginTop: 10, borderRadius: 9 }}
              />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
