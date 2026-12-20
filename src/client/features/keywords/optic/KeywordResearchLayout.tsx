import { useRef, type ReactNode } from "react";
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import { formatLocationLabel } from "@/shared/keyword-locations";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import type { SearchTab } from "@/client/features/search-tabs/types";
import { OverviewPanel } from "./OverviewPanel";
import {
  ConfirmAction,
  fmtInt,
  PageFrame,
  PageHead,
  usePageShortcuts,
} from "@/client/components/optic";
import { SearchTabs } from "@/client/components/optic/SearchTabs";
import { ResultsPanel } from "./ResultsPanel";
import { SearchBar } from "./SearchBar";
import { SelectionDock } from "./SelectionDock";
import { StartPanels } from "./StartPanels";
import { LoadingPanels, NoResults, ResearchError } from "./States";

type Props = {
  controller: KeywordResearchControllerState;
  projectId: string;
  tabs: {
    tabs: SearchTab[];
    activeTabId: string | null;
    selectTab: (tab: SearchTab) => void;
    closeTab: (tabId: string) => void;
    markTabViewed: (tabId: string, when?: number) => void;
  };
  /** Opens a keyword as its own search, in a new tab. */
  onResearch: (keyword: string) => void;
  onShowRecentSearches: () => void;
};

/**
 * Keyword Research in the Optic finish. The page owns its scroll: the head and
 * open searches scroll away, the search bar sticks, and a dock under
 * the page holds the selection bar so it never covers a row.
 */
export function KeywordResearchLayout({
  controller,
  projectId,
  tabs,
  onResearch,
  onShowRecentSearches,
}: Props) {
  const { t } = useLocale();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  usePageShortcuts({
    "/": () => {
      const input = inputRef.current;
      input?.focus();
      input?.setSelectionRange(input.value.length, input.value.length);
    },
    f: () =>
      document
        .querySelector<HTMLButtonElement>("[data-filter-trigger]")
        ?.click(),
  });

  const showDock =
    controller.hasSearched &&
    !controller.isLoading &&
    controller.rows.length > 0;

  return (
    <>
      <PageFrame
        head={
          controller.hasSearched ? (
            <PageHead
              title={t("keywords.title")}
              tabs={
                <SearchTabs
                  projectId={projectId}
                  tabs={tabs.tabs}
                  activeTabId={tabs.activeTabId}
                  onSelect={tabs.selectTab}
                  onClose={tabs.closeTab}
                  onViewed={tabs.markTabViewed}
                />
              }
              actions={
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm"
                  data-testid="keyword-research-recent-searches"
                  onClick={onShowRecentSearches}
                >
                  <ClockCounterClockwiseIcon aria-hidden />
                  {t("keywords.recent_searches")}
                </button>
              }
            />
          ) : (
            <PageHead
              title={t("keywords.title")}
              description={t("keywords.optic.description")}
            />
          )
        }
        band={<SearchBar controller={controller} inputRef={inputRef} />}
        dock={showDock ? <SelectionDock controller={controller} /> : null}
      >
        {controller.hasSearched ? (
          <Results controller={controller} onResearch={onResearch} />
        ) : (
          <StartPanels controller={controller} projectId={projectId} />
        )}
      </PageFrame>
      <SaveDialog controller={controller} />
    </>
  );
}

function Results({
  controller,
  onResearch,
}: {
  controller: KeywordResearchControllerState;
  onResearch: (keyword: string) => void;
}): ReactNode {
  if (controller.isLoading) return <LoadingPanels controller={controller} />;
  const error = controller.researchError;
  if (controller.rows.length === 0) {
    if (!error) return <NoResults controller={controller} />;
    // A second source can fail after we already delivered useful matches
    // and started rankings. Keep both visible without saving partial data.
    return (
      <>
        <ResearchError
          controller={controller}
          message={error}
          inline={!!controller.previewRows}
        />
        {controller.previewRows ? (
          <LoadingPanels controller={controller} />
        ) : null}
      </>
    );
  }
  // A failed refetch keeps the loaded results on screen, under the error.
  return (
    <>
      {error ? (
        <ResearchError controller={controller} message={error} inline />
      ) : null}
      {controller.overviewKeyword ? (
        <OverviewPanel
          controller={controller}
          keyword={controller.overviewKeyword}
          onResearch={onResearch}
        />
      ) : null}
      <ResultsPanel controller={controller} onResearch={onResearch} />
    </>
  );
}

function SaveDialog({
  controller,
}: {
  controller: KeywordResearchControllerState;
}) {
  const { t } = useLocale();
  if (!controller.showSaveDialog) return null;
  const count = controller.selectedKeywordRows.length;
  return (
    <ConfirmAction
      title={
        count === 1
          ? t("keywords.optic.save_title_one")
          : t("keywords.optic.save_title_many", { count: fmtInt(count) })
      }
      confirmLabel={t("keywords.optic.save_confirm")}
      tone="default"
      pending={controller.savePending}
      onClose={() => controller.setShowSaveDialog(false)}
      onConfirm={() => controller.confirmSave()}
      extra={
        controller.locationName ? (
          <p className="o-dialog-body">
            {t("keywords.optic.save_local_note", {
              location: formatLocationLabel(controller.locationName),
            })}
          </p>
        ) : null
      }
    >
      {t("keywords.optic.save_info")}
    </ConfirmAction>
  );
}
