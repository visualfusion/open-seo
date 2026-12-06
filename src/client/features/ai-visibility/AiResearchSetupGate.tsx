import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { WarningIcon, SparkleIcon } from "@phosphor-icons/react";
import { Spinner } from "@/client/components/optic";
import { Field, FieldLabel } from "@/client/components/ui/field";
import { Textarea } from "@/client/components/ui/textarea";
import { InsufficientCreditsError } from "@/client/features/billing/InsufficientCreditsError";
import { getErrorCode } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { WebsiteResearchProgress } from "@/client/features/projects/WebsiteResearchProgress";
import { OpenRouterKeyGate } from "./OpenRouterKeyGate";
import { WebsiteSetupReview } from "@/client/features/projects/WebsiteSetupReview";
import { startAiResearchSetup } from "@/serverFunctions/ai-visibility";
import { updateProjectContext } from "@/serverFunctions/projectContext";
import { saveProjectWebsiteSetup } from "@/serverFunctions/projectWebsite";
import { PROSE_MAX_CHARS } from "@/types/schemas/projectContext";
import type { SaveProjectWebsiteSetup } from "@/types/schemas/projectWebsite";
import {
  AiQueryError,
  aiResearchKeywordsQueryOptions,
  aiResearchSetupQueryOptions,
  aiRunResultsQueryOptions,
  aiTrackerQueryOptions,
  aiVisibilityKey,
} from "./shared";

/**
 * AI visibility needs a tracker. A project with a website but none confirms
 * the spend here, then the server runs setup once: website research and the
 * onboarding competitor review when the overview or competitors are missing,
 * otherwise one keyword and prompt generation, reusing keywords already saved.
 * The run lives on the server, so leaving or reloading the page finds it
 * again. Both paths end on the page that started setup.
 */
export function AiResearchSetupGate({
  projectId,
  children,
}: {
  projectId: string;
  children: ReactNode;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const setupOptions = aiResearchSetupQueryOptions(projectId);
  const setup = useQuery(setupOptions);
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: aiVisibilityKey(projectId) }),
      queryClient.invalidateQueries({
        queryKey: ["projectContext", projectId],
      }),
      queryClient.invalidateQueries({
        queryKey: projectsQueryOptions().queryKey,
      }),
    ]);
  const start = useMutation({
    mutationFn: () => startAiResearchSetup({ data: { projectId } }),
    onSuccess: (data) => queryClient.setQueryData(setupOptions.queryKey, data),
  });
  // A site we can't read, usually because of bot protection, leaves the
  // overview to the user. With one saved, setup no longer reads the site.
  const [overview, setOverview] = useState("");
  const saveOverview = useMutation({
    mutationFn: () =>
      updateProjectContext({
        data: {
          projectId,
          updates: [{ section: "business_overview", content: overview.trim() }],
        },
      }),
    onSuccess: () => {
      // Setup can still fail, so the saved overview mustn't wait for it.
      void queryClient.invalidateQueries({
        queryKey: ["projectContext", projectId],
      });
      start.mutate();
    },
  });
  // Setup writes the tracker, research keywords and a first run. Load what the
  // AI visibility pages read before setup reads ready, so the page that
  // started it doesn't flash what it cached before. A failed load drops that
  // cache instead, so the page loads it again with its own retry and error.
  const loadSetupResults = async () => {
    const tracker = aiTrackerQueryOptions(projectId);
    const keywords = aiResearchKeywordsQueryOptions(projectId);
    await Promise.all([
      queryClient.fetchQuery({ ...tracker, staleTime: 0 }).then(
        ({ recentRuns }) => {
          const runId = recentRuns[0]?.id;
          if (runId)
            return queryClient.prefetchQuery(
              aiRunResultsQueryOptions(projectId, runId),
            );
        },
        () => queryClient.removeQueries({ queryKey: tracker.queryKey }),
      ),
      queryClient
        .fetchQuery({ ...keywords, staleTime: 0 })
        .catch(() =>
          queryClient.removeQueries({ queryKey: keywords.queryKey }),
        ),
    ]);
    await refresh();
  };
  const save = useMutation({
    mutationFn: (accepted: Omit<SaveProjectWebsiteSetup, "projectId">) =>
      saveProjectWebsiteSetup({ data: { ...accepted, projectId } }),
    onSuccess: loadSetupResults,
  });
  const status = setup.data?.status;
  // Setup that finishes anywhere but this gate's save (a background run,
  // another tab) holds the progress screen until the results load, as a saved
  // review keeps its saving state.
  const [lastStatus, setLastStatus] = useState(status);
  const [finishing, setFinishing] = useState(false);
  if (status !== lastStatus) {
    setLastStatus(status);
    const done = lastStatus && lastStatus !== "ready" && status === "ready";
    if (done && !save.isPending) setFinishing(true);
  }
  useEffect(() => {
    if (finishing) void loadSetupResults().finally(() => setFinishing(false));
    // loadSetupResults only reads projectId, which keys this gate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishing]);
  if (setup.isPending) return null;
  if (setup.isError)
    return (
      <AiQueryError
        error={setup.error}
        retry={() => {
          void setup.refetch();
        }}
      />
    );
  if (status === "ready" && !finishing) return children;
  const data = setup.data;
  // Saved results open without an OpenRouter key; only setup needs one.
  return (
    <OpenRouterKeyGate projectId={projectId}>{renderSetup()}</OpenRouterKeyGate>
  );

  function renderSetup() {
    if (data.review)
      return (
        <div className="grid min-h-[calc(100dvh-8rem)] place-items-center">
          <WebsiteSetupReview
            projectId={projectId}
            research={data.review}
            saving={save.isPending}
            error={save.isError}
            onSave={(accepted) => save.mutate(accepted)}
          />
        </div>
      );
    if (status === "running" || start.isPending || finishing)
      return (
        <div className="grid min-h-[calc(100dvh-8rem)] place-items-center">
          <WebsiteResearchProgress
            missingOverview={data.missingOverview}
            missingCompetitors={data.missingCompetitors}
            note={t("ai_visibility.details.you_can_leave_the_page")}
          />
        </div>
      );
    const failed = status === "failed" || start.isError;
    const unreadable = !start.isError && data.failure === "website_unreadable";
    return (
      <div className="grid min-h-[calc(100dvh-8rem)] place-items-center">
        <section
          className="o-panel o-thick o-cast w-full max-w-xl p-8 font-(family-name:--o-font) text-(length:--o-t-sm) leading-5 text-(--o-ink) max-sm:p-5"
          aria-labelledby="ai-setup-title"
        >
          <span className="mb-4 grid size-10 place-items-center rounded-(--o-r-ctl) bg-(--o-accent-tint) text-(--o-accent-text)">
            <SparkleIcon className="size-5" aria-hidden />
          </span>
          <h1
            id="ai-setup-title"
            className="text-(length:--o-t-lg) leading-7 font-semibold tracking-tight"
          >
            {t("ai_visibility.details.setup_heading")}
          </h1>
          <p className="mt-2 text-(length:--o-t-md) leading-[22px] text-(--o-ink-2)">
            {t("ai_visibility.details.setup_body")}
          </p>
          {getErrorCode(start.error) === "INSUFFICIENT_CREDITS" ? (
            <div className="mt-5">
              <InsufficientCreditsError
                title={t(
                  "ai_visibility.details.we_couldn_t_set_up_ai_visibility",
                )}
              />
            </div>
          ) : failed ? (
            <div className="o-error-strip av-error mt-5" role="alert">
              <WarningIcon aria-hidden />
              <span>
                {unreadable
                  ? t("ai_visibility.details.we_couldn_t_read_protection_may")
                  : !start.isError && data.failure === "subrequest_limit"
                    ? t("ai_visibility.details.subrequest_limit")
                    : isEveryAppClientAuthMode()
                      ? t(
                          "ai_visibility.details.we_couldn_t_finish_it_needs_treg",
                        )
                      : t("ai_visibility.details.we_couldn_t_finish_try_again")}
              </span>
            </div>
          ) : null}
          {unreadable && (
            <Field className="mt-5">
              <FieldLabel htmlFor="business-overview">
                {t("ai_visibility.details.what_you_sell_who_and_where")}
              </FieldLabel>
              <Textarea
                id="business-overview"
                value={overview}
                onChange={(event) => setOverview(event.target.value)}
                maxLength={PROSE_MAX_CHARS}
                rows={4}
              />
              {saveOverview.isError && (
                <p className="text-sm text-(--o-bad)">
                  {t("ai_visibility.details.we_couldn_t_save_try_again")}
                </p>
              )}
            </Field>
          )}
          <button
            type="button"
            className="o-btn o-btn-primary o-lg mt-6 w-full"
            disabled={saveOverview.isPending || start.isPending}
            onClick={() =>
              overview.trim() ? saveOverview.mutate() : start.mutate()
            }
          >
            {saveOverview.isPending ? <Spinner size="xs" /> : null}
            {failed
              ? t("ui.error_boundary.try_again")
              : t("ai_visibility.details.start_research")}
          </button>
          <p className="mt-2.5 text-(length:--o-t-xs) leading-[18px] text-(--o-ink-2)">
            {isEveryAppClientAuthMode()
              ? t("ai_visibility.details.setup_cost_everyapp")
              : t("ai_visibility.details.setup_cost_credits")}
          </p>
        </section>
      </div>
    );
  }
}
