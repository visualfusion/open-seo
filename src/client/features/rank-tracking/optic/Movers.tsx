import { useMemo } from "react";
import { ArrowRightIcon } from "@phosphor-icons/react";
import type { RankTrackingRow } from "@/types/schemas/rank-tracking";
import { MoveBadge } from "./cells";
import { biggestMoves, type Device, type Mover } from "./positions";
import { useLocale } from "@/client/lib/i18n";

const MOVER_LIMIT = 5;

export function MoversColumn({
  rows,
  device,
  depth,
  since,
  hasChecks,
  compared,
  onOpenKeyword,
}: {
  rows: RankTrackingRow[];
  device: Device;
  depth: number;
  since: string;
  hasChecks: boolean;
  compared: boolean;
  onOpenKeyword: (row: RankTrackingRow) => void;
}) {
  const { t } = useLocale();
  const { gains, drops } = useMemo(
    () => biggestMoves(rows, device, depth, MOVER_LIMIT),
    [rows, device, depth],
  );
  const none = gains.length === 0 && drops.length === 0;

  return (
    <div className="o-serp rt-movers">
      <div className="o-sub-head">
        <h3 className="o-sub-title">
          {t("ranks.details.biggest_moves")}
          <span className="o-hint">
            {t("ranks.details.since_prefix", { since })}
          </span>
        </h3>
      </div>
      <div className="o-serp-body">
        {!hasChecks ? (
          <p className="rt-movers-empty">
            {t("ranks.details.movers_no_checks")}
          </p>
        ) : !compared ? (
          <p className="rt-movers-empty">
            {t("ranks.details.movers_not_compared")}
          </p>
        ) : none ? (
          <p className="rt-movers-empty">
            {t("ranks.details.movers_none", { since })}
          </p>
        ) : (
          <>
            {gains.length > 0 ? (
              <MoverGroup
                title={t("ranks.details.movers_up")}
                movers={gains}
                device={device}
                depth={depth}
                onOpenKeyword={onOpenKeyword}
              />
            ) : null}
            {drops.length > 0 ? (
              <MoverGroup
                title={t("ranks.details.movers_down")}
                movers={drops}
                device={device}
                depth={depth}
                onOpenKeyword={onOpenKeyword}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function MoverGroup({
  title,
  movers,
  device,
  depth,
  onOpenKeyword,
}: {
  title: string;
  movers: Mover[];
  device: Device;
  depth: number;
  onOpenKeyword: (row: RankTrackingRow) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="rt-mover-group">
      <h4>{title}</h4>
      <ul>
        {movers.map(({ row, move }) => {
          const result = row[device];
          return (
            <li key={row.trackingKeywordId}>
              <button
                type="button"
                className="rt-mover"
                onClick={() => onOpenKeyword(row)}
                title={t("ranks.details.mover_history_title", {
                  keyword: row.keyword,
                })}
              >
                <span className="rt-mover-move">
                  <MoveBadge move={move} />
                </span>
                <span className="rt-mover-kw">{row.keyword}</span>
                <span className="rt-mover-path">
                  <span>{result.previousPosition ?? `>${depth}`}</span>
                  <ArrowRightIcon aria-hidden />
                  <b>{result.position ?? `>${depth}`}</b>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
