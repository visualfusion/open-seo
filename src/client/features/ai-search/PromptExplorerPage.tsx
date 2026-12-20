import { paidSearchOptions } from "@/client/lib/paidSearchOptions";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ColumnsIcon,
  ClockCounterClockwiseIcon,
  SealCheckIcon,
  SparkleIcon,
} from "@phosphor-icons/react";
import {
  PageFrame,
  PageHead,
  usePageShortcuts,
} from "@/client/components/optic";
import { SearchTabs } from "@/client/components/optic/SearchTabs";
import { useHostedPlanGate } from "@/client/features/billing/HostedPlanGate";
import { aiTrackerQueryOptions } from "@/client/features/ai-visibility/shared";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import {
  PROMPT_EXPLORER_STALE_TIME_MS,
  buildPromptExplorerQueryKey,
  promptExplorerQueryFn,
  type PromptExplorerSearch,
} from "@/client/features/ai-search/promptExplorerQuery";
import type { PromptExplorerResult } from "@/types/schemas/ai-search";
import type {
  PromptSearchTabInput,
  SearchTabInput,
} from "@/client/features/search-tabs/types";
import { useSearchTabNavigation } from "@/client/features/search-tabs/useSearchTabNavigation";
import { usePromptExplorerSearchHistory } from "@/client/hooks/usePromptExplorerSearchHistory";
import { useSearchPreview } from "@/client/hooks/useSearchPreview";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import { isDefaultProjectName, ownBrandName } from "@/shared/ai-visibility";
import { projectWebSearchCountry } from "@/shared/prompt-search-countries";
import {
  PROMPT_EXPLORER_MAX_BRAND_LENGTH,
  PROMPT_EXPLORER_MAX_PROMPT_LENGTH,
} from "@/types/schemas/ai-search";
import { PlanGate } from "@/client/features/billing/PlanGate";
import { PromptExplorerLoadingState } from "./components/PromptExplorerLoadingState";
import { PromptExplorerResults } from "./components/PromptExplorerResults";
import { PromptSearchBar } from "./components/PromptSearchBar";
import { PromptStartPanels } from "./components/PromptStartPanels";
import { SearchError } from "./components/SearchError";

type Props = {
  projectId: string;
  urlState: PromptExplorerSearch;
  /** The project's market, for the resting country hint. */
  projectLocationCode: number | undefined;
  onSubmit: (values: PromptExplorerSearch) => void;
  /** Clears the active search, back to recent searches. */
  onClear: () => void;
};

// The tab strip truncates labels to its width; the tooltip shows the full prompt.
function promptTabLabel(input: SearchTabInput) {
  if (input.type !== "prompt") return "";
  return input.models.length > 1
    ? getTranslation(
        "brand_lookup.prompt_explorer.models_tab_suffix",
        undefined,
        {
          prompt: input.prompt,
          count: input.models.length,
        },
      )
    : input.prompt;
}

/**
 * Prompt Explorer in the Optic finish, a sibling of Keyword Research: the
 * title and open searches on one row, the search bar sticking under them, and
 * the answers below.
 */
export function PromptExplorerPage(props: Props) {
  const { t } = useLocale();
  const gateFeatures = [
    {
      icon: ColumnsIcon,
      title: t("ai_visibility.explorer_bullet_1_title"),
      body: t("ai_visibility.explorer_bullet_1_body"),
    },
    {
      icon: SealCheckIcon,
      title: t("ai_visibility.explorer_bullet_2_title"),
      body: t("ai_visibility.explorer_bullet_2_body"),
    },
    {
      icon: SparkleIcon,
      title: t("ai_visibility.explorer_bullet_3_title"),
      body: t("brand_lookup.details.pe_bullet3_body"),
    },
  ];
  return (
    <PlanGate
      projectId={props.projectId}
      feature={t("ai_visibility.explorer_title")}
      description={t("brand_lookup.details.pe_gate_desc")}
      features={gateFeatures}
    >
      <PromptExplorer {...props} />
    </PlanGate>
  );
}

function PromptExplorer({
  projectId,
  urlState,
  projectLocationCode,
  onSubmit,
  onClear,
}: Props) {
  const { t } = useLocale();
  const planStatus = useHostedPlanGate();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [form, setForm] = useState<PromptExplorerSearch>(urlState);
  const [validationError, setValidationError] = useState<string | null>(null);
  const {
    history,
    isLoaded: historyLoaded,
    addSearch,
    removeHistoryItem,
  } = usePromptExplorerSearchHistory(projectId);

  const projectsQuery = useQuery(projectsQueryOptions());
  const trackerQuery = useQuery(aiTrackerQueryOptions(projectId));
  const project = projectsQuery.data?.find((row) => row.id === projectId);
  const trackedOwn = trackerQuery.data?.brands.find((brand) => brand.own)?.name;
  const ownBrand =
    trackedOwn ??
    (project && !isDefaultProjectName(ownBrandName(project))
      ? ownBrandName(project)
      : null);
  const brandSuggestions = [
    ...(ownBrand ? [ownBrand] : []),
    ...(trackerQuery.data?.brands ?? [])
      .filter((brand) => !brand.own)
      .map((brand) => brand.name),
  ].slice(0, 6);
  const defaultCountry =
    (projectLocationCode != null &&
      projectWebSearchCountry(projectLocationCode, form.models)) ||
    "default";

  const trimmedPrompt = urlState.prompt.trim();
  const hasActivePrompt = trimmedPrompt.length > 0;

  const urlInput = useMemo<PromptSearchTabInput | null>(() => {
    const prompt = urlState.prompt.trim();
    if (!prompt) return null;
    return {
      type: "prompt",
      ...urlState,
      prompt,
      highlightBrand: urlState.highlightBrand.trim(),
    };
  }, [urlState]);

  const searchTabs = useSearchTabNavigation({
    storageKey: `prompt-explorer:${projectId}`,
    urlInput,
    getLabel: promptTabLabel,
    navigateToInput: useCallback(
      (input: SearchTabInput | null) => {
        if (input?.type !== "prompt") {
          onClear();
          return;
        }
        const { type: _type, ...search } = input;
        onSubmit(search);
      },
      [onClear, onSubmit],
    ),
  });

  const queryKey = buildPromptExplorerQueryKey(projectId, urlState);
  const [partial, setPartial] =
    useSearchPreview<PromptExplorerResult>(queryKey);
  const exploreQuery = useQuery({
    queryKey,
    queryFn: () => {
      setPartial(null);
      return promptExplorerQueryFn(projectId, urlState, setPartial);
    },
    // Client-side gate is a UX optimization only; the paywall is enforced
    // in the shared service before any DataForSEO spend,
    // so a stale free-plan window here just yields a rejected request, not cost.
    ...paidSearchOptions(hasActivePrompt && planStatus === "paid"),
    staleTime: PROMPT_EXPLORER_STALE_TIME_MS,
    gcTime: PROMPT_EXPLORER_STALE_TIME_MS,
  });

  // Back, forward and history links replace the draft. A refresh of the
  // project data can recreate urlState without changing its values.
  const urlKey = JSON.stringify(urlState);
  const resetForm = useEffectEvent(() => {
    setForm(urlState);
    setValidationError(null);
  });
  useEffect(() => {
    resetForm();
  }, [urlKey]);

  // The first usable answer is enough to revisit this prompt from history.
  const historyKey = JSON.stringify(queryKey);
  const lastRecorded = useRef<string | null>(null);
  useEffect(() => {
    if (
      !urlInput ||
      (!partial && !exploreQuery.isSuccess) ||
      lastRecorded.current === historyKey
    )
      return;
    lastRecorded.current = historyKey;
    const { type: _type, ...search } = urlInput;
    addSearch(search);
  }, [urlInput, partial, exploreQuery.isSuccess, historyKey, addSearch]);

  usePageShortcuts({
    "/": () => {
      const input = inputRef.current;
      input?.focus();
      input?.setSelectionRange(input.value.length, input.value.length);
    },
  });

  const update = <K extends keyof PromptExplorerSearch>(
    key: K,
    value: PromptExplorerSearch[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (validationError) setValidationError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = form.prompt.trim();
    if (trimmed.length === 0) {
      setValidationError(t("brand_lookup.details.pe_err_enter_prompt"));
      inputRef.current?.focus();
      return;
    }
    if (trimmed.length > PROMPT_EXPLORER_MAX_PROMPT_LENGTH) return;
    if (form.highlightBrand.trim().length > PROMPT_EXPLORER_MAX_BRAND_LENGTH) {
      setValidationError(
        t("brand_lookup.prompt_explorer.err_brand_max", {
          max: PROMPT_EXPLORER_MAX_BRAND_LENGTH,
        }),
      );
      return;
    }
    if (form.models.length === 0) {
      setValidationError(t("brand_lookup.details.pe_err_select_model"));
      return;
    }
    setValidationError(null);
    onSubmit({
      ...form,
      prompt: trimmed,
      highlightBrand: form.highlightBrand.trim(),
    });
  };

  const errorMessage =
    hasActivePrompt && exploreQuery.isError
      ? getStandardErrorMessage(
          exploreQuery.error,
          t("brand_lookup.details.pe_err_load_failed"),
        )
      : null;
  const result = hasActivePrompt ? (exploreQuery.data ?? partial) : undefined;
  const retry = () => void exploreQuery.refetch();

  return (
    <PageFrame
      head={
        hasActivePrompt ? (
          <PageHead
            title={t("ai_visibility.explorer_title")}
            tabs={
              <SearchTabs
                projectId={projectId}
                tabs={searchTabs.tabs}
                activeTabId={searchTabs.activeTabId}
                onSelect={searchTabs.selectTab}
                onClose={searchTabs.closeTab}
                onViewed={searchTabs.markTabViewed}
              />
            }
            actions={
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm"
                onClick={() => {
                  searchTabs.setActiveTab(null);
                  onClear();
                }}
              >
                <ClockCounterClockwiseIcon aria-hidden />
                {t("brand_lookup.recent_searches")}
              </button>
            }
          />
        ) : (
          <PageHead
            title={t("ai_visibility.explorer_title")}
            description={t("brand_lookup.details.pe_page_desc")}
          />
        )
      }
      band={
        <PromptSearchBar
          form={form}
          update={update}
          onSubmit={handleSubmit}
          validationError={validationError}
          inputRef={inputRef}
          defaultCountry={defaultCountry}
          brandSuggestions={brandSuggestions}
        />
      }
    >
      {!hasActivePrompt ? (
        <PromptStartPanels
          projectId={projectId}
          history={history}
          historyLoaded={historyLoaded}
          onRemove={removeHistoryItem}
          settings={{
            models: form.models,
            webSearch: form.webSearch,
            webSearchCountryCode: form.webSearchCountryCode,
          }}
          ownBrand={ownBrand}
        />
      ) : exploreQuery.isPending && !result ? (
        <PromptExplorerLoadingState
          brand={urlState.highlightBrand.trim()}
          models={urlState.models}
        />
      ) : result ? (
        <>
          {errorMessage ? (
            <SearchError
              title={t("brand_lookup.details.pe_models_couldnt_be_asked")}
              error={exploreQuery.error}
              message={`${errorMessage} ${t("ai.details.pe_showing_arrived_answers")}`}
              onRetry={retry}
              retrying={exploreQuery.isFetching}
              inline
            />
          ) : null}
          <PromptExplorerResults
            key={`${result.fetchedAt}:${historyKey}`}
            result={result}
            requested={exploreQuery.isPending ? urlState.models : undefined}
            projectId={projectId}
            onRetry={retry}
            retrying={exploreQuery.isFetching}
          />
        </>
      ) : errorMessage ? (
        <SearchError
          title={t("brand_lookup.details.pe_models_couldnt_be_asked")}
          error={exploreQuery.error}
          message={errorMessage}
          onRetry={retry}
          retrying={exploreQuery.isFetching}
          inline={false}
        />
      ) : null}
    </PageFrame>
  );
}
