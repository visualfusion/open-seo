import { useState } from "react";
import {
  ClockCounterClockwiseIcon,
  ChatCenteredTextIcon,
} from "@phosphor-icons/react";
import { sort, uniqueBy } from "remeda";
import { Favicon, Panel } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { aiBrandLabel, type AiPrompt } from "@/shared/ai-visibility";
import { summarizeAiBrands } from "@/shared/ai-visibility-results";
import type { getAiVisibilityResults } from "@/serverFunctions/ai-visibility";
import { aiEngineSchema } from "@/types/schemas/ai-visibility";
import {
  AnswerGrid,
  AnswerView,
  answered,
  type Execution,
} from "./AnswerPanel";
import { pct, ResultLegend } from "./marks";
import {
  inPromptPeriod,
  periodIsValid,
  PromptDateRange,
  PromptRange,
  promptPeriod,
} from "./PromptDateRange";

const VISIBLE_BRANDS = 5;

/**
 * A prompt's answers over a period: how often they mention and cite you and
 * the brands they mention, then a grid of every answer by AI model and run,
 * with the one picked in the grid below it.
 */
export function PromptAnalysis({
  projectId,
  prompt,
  history,
  canRun,
}: {
  projectId: string;
  prompt: AiPrompt | undefined;
  history: Awaited<ReturnType<typeof getAiVisibilityResults>>;
  canRun: boolean;
}) {
  const { t } = useLocale();
  const [period, setPeriod] = useState(() => promptPeriod());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [allBrands, setAllBrands] = useState(false);
  const executions: Execution[] = sort(
    history.historyRuns.flatMap((run) =>
      history.rows
        .filter(
          (row) =>
            row.runId === run.id &&
            inPromptPeriod(row.collectedAt ?? run.createdAt, period),
        )
        .map((observation) => ({ observation, run })),
    ),
    (a, b) =>
      b.run.createdAt.localeCompare(a.run.createdAt) ||
      (b.observation.collectedAt ?? b.run.createdAt).localeCompare(
        a.observation.collectedAt ?? a.run.createdAt,
      ),
  );
  const selected =
    executions.find(({ observation }) => observation.id === selectedId) ??
    executions.find(answered) ??
    executions[0];
  const summaries = sort(
    summarizeAiBrands(executions.map(({ observation }) => observation)),
    (a, b) =>
      b.mentions - a.mentions ||
      Number(b.own) - Number(a.own) ||
      b.citations - a.citations,
  );
  const own = summaries.find((brand) => brand.own);
  const totalMentions = summaries.reduce((sum, b) => sum + b.mentions, 0);
  // Oldest on the left, so time reads left to right like the tracking chart.
  const runs = sort(
    uniqueBy(
      executions.map(({ run }) => run),
      (run) => run.id,
    ),
    (a, b) => a.createdAt.localeCompare(b.createdAt),
  );
  const engines = aiEngineSchema.options.filter((engine) =>
    executions.some(({ observation }) => observation.engine === engine),
  );
  // With one answer there is nothing to pick, so no grid.
  const showGrid = executions.length > 1;
  const shownBrands = allBrands
    ? summaries
    : summaries.slice(0, VISIBLE_BRANDS);

  if (!history.rows.length)
    return (
      <Panel>
        <div className="o-msg">
          <span className="o-ic">
            <ChatCenteredTextIcon aria-hidden />
          </span>
          <h3>{t("ai_visibility.details.no_answers_yet")}</h3>
          <p>
            {canRun
              ? t("ai_visibility.details.prompt_no_answers_can_run")
              : t("ai_visibility.details.prompt_no_answers_paused")}
          </p>
        </div>
      </Panel>
    );

  return (
    <>
      <section
        className="o-panel o-thick o-cast av-psum"
        data-empty={executions.length ? undefined : ""}
        aria-labelledby="av-psum-title"
      >
        <div className="av-psum-top">
          <div className="o-ov-head">
            <h2 className="o-sr" id="av-psum-title">
              {t("ai_visibility.details.answers_in_this_period")}
            </h2>
            <PromptDateRange value={period} onChange={setPeriod} />
          </div>
          {executions.length ? (
            <dl className="o-metrics">
              <div className="o-metric">
                <dt>{t("ui.ai_visibility_ext.answer_view.mentioned")}</dt>
                <dd>
                  <span className="o-v">
                    {own ? `${pct(own.mentions, own.answers) ?? 0}%` : "–"}
                  </span>
                  {own ? (
                    <span className="o-u">
                      {t("ai_visibility.details.in_value_of_value_answers", {
                        v1: own.mentions,
                        v2: own.answers,
                      })}
                    </span>
                  ) : null}
                </dd>
              </div>
              <div className="o-metric">
                <dt>{t("ui.ai_visibility_ext.answer_view.cited")}</dt>
                <dd>
                  <span className="o-v">
                    {own ? `${pct(own.citations, own.answers) ?? 0}%` : "–"}
                  </span>
                  {own ? (
                    <span className="o-u">
                      {t("ai_visibility.details.in_value_of_value_answers", {
                        v1: own.citations,
                        v2: own.answers,
                      })}
                    </span>
                  ) : null}
                </dd>
              </div>
              <div
                className="o-metric"
                title={t("ai_visibility.details.avg_position_you_help")}
              >
                <dt>{t("ai_visibility.col_avg_position")}</dt>
                <dd>
                  {own?.positionCount ? (
                    <>
                      <span className="o-v">
                        {(own.positionTotal / own.positionCount).toFixed(1)}
                      </span>
                      <span className="o-u">
                        {t("ai_visibility.details.when_mentioned")}
                      </span>
                    </>
                  ) : (
                    <span className="o-v o-nil">–</span>
                  )}
                </dd>
              </div>
              <div className="o-metric">
                <dt>{t("brand_lookup.sov.title")}</dt>
                <dd>
                  <span className="o-v">
                    {own && totalMentions
                      ? `${pct(own.mentions, totalMentions)}%`
                      : "–"}
                  </span>
                  {own && totalMentions ? (
                    <span className="o-u">
                      {t("ai_visibility.details.of_brand_mentions")}
                    </span>
                  ) : null}
                </dd>
              </div>
            </dl>
          ) : null}
        </div>
        {executions.length ? (
          <div className="av-brands">
            <h3 className="o-sub-title">{t("ai_visibility.details.brands")}</h3>
            <div
              role="table"
              aria-label={t("ai_visibility.details.brands_in_these_answers")}
            >
              <div className="av-brands-row av-brands-th" role="row">
                <span role="columnheader">{t("ai_visibility.col_brand")}</span>
                <span role="columnheader">
                  {t("ai_visibility.col_mentioned_in")}
                </span>
                <span role="columnheader">
                  {t("ai_visibility.col_cited_in")}
                </span>
              </div>
              {shownBrands.map((brand) => (
                <div
                  key={brand.domain}
                  className="av-brands-row"
                  role="row"
                  title={t(
                    "ai_visibility.details.mentioned_and_cited_in_answers",
                    {
                      mentioned: brand.mentions,
                      answers: brand.answers,
                      cited: brand.citations,
                    },
                  )}
                >
                  <span className="av-brands-name" role="cell">
                    <Favicon domain={brand.domain} />
                    <span>{aiBrandLabel(brand)}</span>
                    {brand.own ? (
                      <span className="av-pill av-pill-you">
                        {t("ai_visibility.badge_you")}
                      </span>
                    ) : null}
                  </span>
                  <span role="cell">
                    {pct(brand.mentions, brand.answers) ?? 0}%
                  </span>
                  <span role="cell">
                    {pct(brand.citations, brand.answers) ?? 0}%
                  </span>
                </div>
              ))}
            </div>
            {summaries.length > VISIBLE_BRANDS ? (
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm av-brands-more"
                onClick={() => setAllBrands(!allBrands)}
              >
                {allBrands
                  ? t("ai_visibility.details.show_fewer")
                  : t("ui.expandable_list.show_more", {
                      count: summaries.length - VISIBLE_BRANDS,
                    })}
              </button>
            ) : null}
          </div>
        ) : (
          <div className="o-msg o-msg-divider o-compact">
            <span className="o-ic">
              <ClockCounterClockwiseIcon aria-hidden />
            </span>
            <h3>{t("ai_visibility.details.no_answers_in_this_period")}</h3>
            <p>
              {periodIsValid(period)
                ? t("ai_visibility.details.choose_longer_period")
                : t("ai_visibility.details.choose_a_start_date_end_date")}
            </p>
            <div className="o-actions">
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={() => setPeriod(promptPeriod(PromptRange.All))}
              >
                {t("ai_visibility.details.show_all_history")}
              </button>
            </div>
          </div>
        )}
      </section>
      {selected ? (
        <section
          className="o-panel o-thick o-cast"
          aria-label={t("ai_visibility.details.answers")}
        >
          {showGrid ? (
            <div className="av-answers-top">
              <div className="o-sub-head">
                <h2 className="o-sub-title">
                  {t("ai_visibility.details.answers")}
                </h2>
                <ResultLegend />
              </div>
              <AnswerGrid
                runs={runs}
                engines={engines}
                executions={executions}
                selectedId={selected.observation.id}
                onSelect={setSelectedId}
              />
            </div>
          ) : null}
          <AnswerView
            projectId={projectId}
            prompt={prompt}
            selected={selected}
          />
        </section>
      ) : null}
      {history.truncated ? (
        <p className="av-foot-note">
          {t("ai_visibility.details.history_covers_50_runs")}
        </p>
      ) : null}
    </>
  );
}
