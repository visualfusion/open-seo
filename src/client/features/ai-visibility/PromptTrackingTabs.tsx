import { useNavigate } from "@tanstack/react-router";
import { Seg } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";

export const PROMPT_TRACKING_TABS = [
  { value: "prompts", labelKey: "ai_visibility.tab_prompts" },
  { value: "competitors", labelKey: "ai_visibility.tab_competitors" },
  { value: "citations", labelKey: "ai_visibility.tab_citations" },
] as const;
export type PromptTrackingTab = (typeof PROMPT_TRACKING_TABS)[number]["value"];

/**
 * Switches the tracking page's main panel between prompts, competitors and
 * citations. It sits where the panel's title would, and the view is kept in
 * the URL.
 */
export function ViewSwitch({
  projectId,
  tab,
  counts,
}: {
  projectId: string;
  tab: PromptTrackingTab;
  counts: Partial<Record<PromptTrackingTab, number>>;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  return (
    <Seg
      label={t("ai_visibility.details.view_label")}
      value={tab}
      onChange={(next) =>
        void navigate({
          to: "/p/$projectId/ai-visibility",
          params: { projectId },
          // Like other tabbed pages, Back leaves the page.
          replace: true,
          search: { tab: next === "prompts" ? undefined : next },
        })
      }
      options={PROMPT_TRACKING_TABS.map((item) => ({
        value: item.value,
        label: (
          <>
            {t(item.labelKey)}
            {counts[item.value] != null ? (
              <span className="av-seg-count">{counts[item.value]}</span>
            ) : null}
          </>
        ),
      }))}
    />
  );
}
