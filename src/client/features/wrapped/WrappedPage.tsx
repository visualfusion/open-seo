import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { GiftIcon, InfoIcon, WarningIcon } from "@phosphor-icons/react";
import {
  Btn,
  PageFrame,
  PageHead,
  Panel,
  SectionMessage,
} from "@/client/components/optic";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { GoogleConnectionCard } from "@/client/features/integrations/GoogleConnectionCard";
import { WrappedDeck } from "@/client/features/wrapped/WrappedDeck";
import {
  baselineLabel,
  buildSlides,
  periodLabel,
  type WrappedDeckData,
} from "@/client/features/wrapped/wrappedSlides";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { NotFound } from "@/client/components/NotFound";
import { useLocale } from "@/client/lib/i18n";
import { getSeoWrapped } from "@/serverFunctions/wrapped";

function seoWrappedQueryOptions(projectId: string) {
  return {
    queryKey: ["seoWrapped", projectId],
    queryFn: () => getSeoWrapped({ data: { projectId } }),
    // Search Console numbers move daily at most.
    staleTime: 10 * 60 * 1000,
    // Not found while SEO Wrapped is switched off: no point asking again.
    retry: (failures: number, error: Error) =>
      getErrorCode(error) !== "NOT_FOUND" && failures < 3,
  };
}

export function WrappedPage({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const deckQuery = useQuery(seoWrappedQueryOptions(projectId));
  const deck = deckQuery.data;
  if (getErrorCode(deckQuery.error) === "NOT_FOUND") return <NotFound />;

  return (
    <div className="o-area-wrapped">
      <PageFrame
        head={
          <PageHead
            title={t("wrapped.title")}
            actions={
              deck && buildSlides(deck).length > 0 ? (
                <HowItsCounted deck={deck} />
              ) : null
            }
          />
        }
      >
        {deckQuery.isPending ? (
          <div className="wr-page">
            <div className="wr-deck" aria-busy>
              <div className="wr-slide wr-slide-loading" />
            </div>
          </div>
        ) : deckQuery.isError ? (
          <Panel>
            <SectionMessage
              icon={WarningIcon}
              tone="bad"
              title={t("wrapped.page.load_error_title")}
              actions={
                <Btn
                  size="sm"
                  pending={deckQuery.isFetching}
                  onClick={() => void deckQuery.refetch()}
                >
                  {t("wrapped.page.try_again")}
                </Btn>
              }
            >
              {getStandardErrorMessage(
                deckQuery.error,
                t("wrapped.page.fallback_error"),
              )}
            </SectionMessage>
          </Panel>
        ) : (
          <WrappedContent projectId={projectId} deck={deckQuery.data} />
        )}
      </PageFrame>
    </div>
  );
}

function WrappedContent({
  projectId,
  deck,
}: {
  projectId: string;
  deck: WrappedDeckData | null;
}) {
  const { t } = useLocale();
  // No deck until the project has a Search Console property. Connecting here
  // keeps a visitor from a shared slide on this page: the months of history
  // Search Console holds make a whole deck at once.
  if (!deck) {
    return <GoogleConnectionCard provider="gsc" projectId={projectId} start />;
  }
  const slides = buildSlides(deck);
  if (slides.length === 0) {
    return (
      <Panel>
        <SectionMessage
          icon={GiftIcon}
          title={t("wrapped.page.empty_title")}
          actions={
            <Link
              className="o-btn o-btn-secondary o-sm"
              to="/p/$projectId/rank-tracking"
              params={{ projectId }}
            >
              {t("wrapped.page.track_rankings")}
            </Link>
          }
        >
          {t("wrapped.page.empty_body")}
        </SectionMessage>
      </Panel>
    );
  }
  return (
    <div className="wr-page">
      <WrappedDeck deck={deck} slides={slides} />
    </div>
  );
}

// The dates the deck compares, out of the way of the slides.
function HowItsCounted({ deck }: { deck: WrappedDeckData }) {
  const { t } = useLocale();
  return (
    <Popover>
      <PopoverTrigger
        render={<button type="button" className="o-btn o-btn-quiet o-sm" />}
      >
        <InfoIcon aria-hidden />
        {t("wrapped.page.how_counted")}
      </PopoverTrigger>
      <PopoverContent align="end" className="wr-rule w-80">
        <p>
          {t("wrapped.page.how_counted_body", {
            period: periodLabel(deck.period),
            baseline: baselineLabel(deck.period),
          })}
        </p>
      </PopoverContent>
    </Popover>
  );
}
