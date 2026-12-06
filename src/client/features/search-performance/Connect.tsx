import {
  ArrowsDownUpIcon,
  ChartLineIcon,
  TargetIcon,
} from "@phosphor-icons/react";
import { GoogleConnectionCard } from "@/client/features/integrations/GoogleConnectionCard";
import { useLocale } from "@/client/lib/i18n";

const FEATURES = [
  {
    icon: ChartLineIcon,
    titleKey: "search_performance.optic.performance_title",
    textKey: "search_performance.optic.performance_desc",
  },
  {
    icon: ArrowsDownUpIcon,
    titleKey: "search_performance.optic.what_moved",
    textKey: "search_performance.optic.what_moved_desc",
  },
  {
    icon: TargetIcon,
    titleKey: "search_performance.optic.opportunities",
    textKey: "search_performance.optic.opportunities_desc",
  },
];

/**
 * Before Search Console is connected: the connection, centred (link a Google
 * account, then choose a property), over what this page will show.
 */
export function ConnectSearchConsole({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  return (
    <GoogleConnectionCard
      provider="gsc"
      projectId={projectId}
      start
      footer={
        <ul
          className="sp-start-features"
          aria-label={t("search_performance.optic.what_you_see_here")}
        >
          {FEATURES.map(({ icon: Icon, titleKey, textKey }) => (
            <li key={titleKey}>
              <Icon aria-hidden />
              <b>{t(titleKey)}</b>
              <span>{t(textKey)}</span>
            </li>
          ))}
        </ul>
      }
    />
  );
}
