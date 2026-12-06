import { useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import {
  DataGrid,
  fmtInt,
  PanelHead,
  type GridColumn,
} from "@/client/components/optic";
import { formatModelLabel } from "@/shared/prompt-explorer-labels";
import { useLocale } from "@/client/lib/i18n";
import type {
  PromptExplorerModel,
  PromptExplorerModelResult,
  PromptExplorerResult,
} from "@/types/schemas/ai-search";
import { ago, ModelIcon } from "./marks";
import { Reader } from "./PromptAnswerReader";

/**
 * One prompt's answers. With several models, a comparison opens the page:
 * which answers mention the brand, searched the web, and cite sources. The
 * picked answer reads below it in full, its sources alongside.
 */
export function PromptExplorerResults({
  result,
  projectId,
  onRetry,
  retrying,
}: {
  result: PromptExplorerResult;
  projectId: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  const first =
    result.results.find((entry) => entry.status === "success") ??
    result.results[0];
  const [picked, setPicked] = useState<PromptExplorerModel | undefined>(
    first?.model,
  );
  const current =
    result.results.find((entry) => entry.model === picked) ?? first;
  if (!current) return null;
  const answered = ago(new Date(result.fetchedAt).getTime());

  return (
    <>
      {result.results.length > 1 ? (
        <Comparison
          result={result}
          current={current.model}
          onPick={setPicked}
          answered={answered}
        />
      ) : null}
      <Reader
        entry={current}
        brand={result.highlightBrand}
        projectId={projectId}
        answered={result.results.length > 1 ? null : answered}
        onRetry={onRetry}
        retrying={retrying}
      />
    </>
  );
}

function Comparison({
  result,
  current,
  onPick,
  answered,
}: {
  result: PromptExplorerResult;
  current: PromptExplorerModel;
  onPick: (model: PromptExplorerModel) => void;
  answered: string;
}) {
  const { t } = useLocale();
  const brand = result.highlightBrand;
  const columns: GridColumn<PromptExplorerModelResult>[] = [
    {
      id: "model",
      header: t("brand_lookup.details.pe_model"),
      width: "minmax(150px, 1fr)",
      cell: (entry) => (
        <span className="pe-model">
          <ModelIcon k={entry.model} />
          <b>{formatModelLabel(entry.model)}</b>
          {entry.status === "success" ? (
            entry.modelName ? (
              <span className="pe-model-id">{entry.modelName}</span>
            ) : null
          ) : entry.errorCode === "UNSUPPORTED_COUNTRY" ? (
            <span className="pe-state">
              {t("brand_lookup.prompt_explorer.status_skipped")}
            </span>
          ) : (
            <span className="pe-state pe-bad">
              {t("brand_lookup.details.pe_didnt_answer")}
            </span>
          )}
        </span>
      ),
    },
    ...(brand
      ? [
          {
            id: "brand",
            header: t("ai_visibility.details.brand_mentioned"),
            width: "minmax(100px, 200px)",
            help: t("brand_lookup.details.pe_brand_mentioned_help", { brand }),
            cell: (entry: PromptExplorerModelResult) =>
              entry.status !== "success" || entry.brandMentioned == null ? (
                <span className="o-nil">–</span>
              ) : entry.brandMentioned ? (
                <span className="pe-yes">
                  <CheckIcon aria-hidden />
                  {t("brand_lookup.details.pe_yes")}
                </span>
              ) : (
                <span className="pe-no">{t("brand_lookup.details.pe_no")}</span>
              ),
          },
        ]
      : []),
    {
      id: "web",
      header: t("brand_lookup.details.pe_web_search"),
      width: "132px",
      hideBelow: 560,
      cell: (entry) =>
        entry.status !== "success" ? (
          <span className="o-nil">–</span>
        ) : entry.webSearch ? (
          t("brand_lookup.details.pe_searched")
        ) : (
          <span className="pe-no">
            {t("brand_lookup.details.pe_didnt_search")}
          </span>
        ),
    },
    {
      id: "sources",
      header: t("ai_visibility.details.sources"),
      width: "80px",
      align: "end",
      cell: (entry) =>
        entry.status !== "success" ? (
          <span className="o-nil">–</span>
        ) : entry.citations.length === 0 ? (
          <span className="o-nil">0</span>
        ) : (
          fmtInt(entry.citations.length)
        ),
    },
  ];

  return (
    <section
      className="o-panel pe-compare o-thick o-cast"
      aria-labelledby="answers-title"
    >
      <PanelHead
        id="answers-title"
        title={t("brand_lookup.details.pe_answers")}
        count={result.results.length}
        actions={
          <span className="pe-when">
            {t("brand_lookup.details.pe_answered_ago", { answered })}
          </span>
        }
      />
      <DataGrid
        label={t("brand_lookup.details.pe_answers_by_model")}
        columns={columns}
        rows={result.results}
        getRowId={(entry) => entry.model}
        currentRowId={current}
        onRowOpen={(entry) => onPick(entry.model)}
      />
    </section>
  );
}
