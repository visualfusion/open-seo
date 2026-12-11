import { InfoIcon } from "@phosphor-icons/react";
import {
  getCurrentLocale,
  getTranslation,
  type Locale,
  useLocale,
} from "@/client/lib/i18n";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/client/components/ui/tooltip";
import type { GscBrandedClassification } from "@/shared/gsc";
import type {
  SearchPerformanceDevice,
  SearchPerformanceScope,
  SearchPerformanceType,
} from "@/types/schemas/search-performance";

export function getTypeLabels(
  locale: Locale = getCurrentLocale(),
): Record<SearchPerformanceType, string> {
  return {
    web: getTranslation("search_performance.optic.type_web", locale),
    webMultimodal: getTranslation(
      "search_performance.optic.type_web_multimodal",
      locale,
    ),
    discover: getTranslation("search_performance.types.discover", locale),
    googleNews: getTranslation("search_performance.types.googleNews", locale),
  };
}

export function getScopeLabels(
  locale: Locale = getCurrentLocale(),
): Record<SearchPerformanceScope, string> {
  return {
    overall: getTranslation("search_performance.optic.scope_overall", locale),
    generativeAi: getTranslation(
      "search_performance.optic.scope_generative_ai",
      locale,
    ),
  };
}

export function AiSearchLabel() {
  const { locale, t } = useLocale();
  const scopeLabels = getScopeLabels(locale);
  return (
    <span className="sp-ai-label">
      <span>{scopeLabels.generativeAi}</span>
      <Tooltip>
        <TooltipTrigger
          delay={150}
          render={
            <span
              className="sp-ai-info"
              onClick={(event) => event.stopPropagation()}
            />
          }
        >
          <InfoIcon aria-hidden />
        </TooltipTrigger>
        <TooltipContent align="start" alignOffset={-10}>
          {t("search_performance.optic.ai_search_tooltip")}
        </TooltipContent>
      </Tooltip>
    </span>
  );
}

export function getDeviceLabels(
  locale: Locale = getCurrentLocale(),
): Record<SearchPerformanceDevice, string> {
  return {
    DESKTOP: getTranslation("search_performance.devices.desktop", locale),
    MOBILE: getTranslation("search_performance.devices.mobile", locale),
    TABLET: getTranslation("search_performance.devices.tablet", locale),
  };
}

export function getBrandLabels(
  locale: Locale = getCurrentLocale(),
): Record<GscBrandedClassification, string> {
  return {
    BRANDED: getTranslation("search_performance.optic.brand_branded", locale),
    NON_BRANDED: getTranslation(
      "search_performance.optic.brand_non_branded",
      locale,
    ),
  };
}
