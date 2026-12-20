import type {
  RankCheckResult,
  SerpLiveItem,
} from "@/server/lib/dataforseo/serp";

// Both providers page Google results in tens, up to ten pages.
export function clampSerpDepth(depth: number): number {
  return Math.min(100, Math.max(10, depth));
}

function getItemDomain(item: SerpLiveItem): string | null {
  if (item.domain) return item.domain.toLowerCase();
  if (item.url) {
    try {
      return new URL(item.url).hostname.toLowerCase();
    } catch {
      return null;
    }
  }
  return null;
}

export function buildRankCheckResult(
  input: { keywordId: string; keyword: string; targetDomain: string },
  items: SerpLiveItem[],
): RankCheckResult {
  const target = input.targetDomain.toLowerCase();

  const isTargetMatch = (item: SerpLiveItem) => {
    const domain = getItemDomain(item);
    if (!domain) return false;
    return domain === target || domain.endsWith(`.${target}`);
  };

  const organicMatch = items.find(
    (item) => item.type === "organic" && isTargetMatch(item),
  );
  const fallbackMatch =
    organicMatch ?? items.find((item) => isTargetMatch(item));

  return {
    keywordId: input.keywordId,
    keyword: input.keyword,
    // rank_group = position among organic results only (what users count as
    // "my ranking"). rank_absolute would also count SERP features (local
    // pack, PAA, AI overviews) and reads as worse than what users see.
    position: fallbackMatch
      ? (fallbackMatch.rank_group ?? fallbackMatch.rank_absolute ?? 1)
      : null,
    url: fallbackMatch?.url ?? null,
    serpFeatures: [...new Set(items.map((item) => item.type).filter(Boolean))],
  };
}
