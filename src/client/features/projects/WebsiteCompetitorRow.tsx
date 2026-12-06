import { CheckIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { DomainFavicon } from "@/client/features/ai-visibility/DomainFavicon";
import { Btn } from "@/client/components/optic";
import { Input } from "@/client/components/ui/input";
import { useLocale } from "@/client/lib/i18n";

export type WebsiteCompetitor = {
  id: string;
  name: string;
  domain: string;
  notes: string;
};

export function WebsiteCompetitorRow({
  competitor,
  index,
  editing,
  onChange,
  onEdit,
  onRemove,
}: {
  competitor: WebsiteCompetitor;
  index: number;
  editing: boolean;
  onChange: (competitor: WebsiteCompetitor) => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const { t } = useLocale();
  const displayName =
    competitor.name ||
    t("context.website_setup.competitor_fallback_name", {
      index: index + 1,
    });
  return (
    <tr>
      <td>
        <span className="flex items-center gap-2">
          <DomainFavicon domain={competitor.domain} />
          {editing ? (
            <Input
              autoFocus
              aria-label={t("context.website_setup.competitor_name_aria", {
                index: index + 1,
              })}
              placeholder={t(
                "context.website_setup.competitor_name_placeholder",
              )}
              required
              maxLength={120}
              value={competitor.name}
              onChange={(event) =>
                onChange({ ...competitor, name: event.target.value })
              }
            />
          ) : (
            <span className="font-medium">{competitor.name}</span>
          )}
        </span>
      </td>
      <td>
        {editing ? (
          <Input
            aria-label={t("context.website_setup.competitor_website_aria", {
              index: index + 1,
            })}
            placeholder={t("projects.create.domain_placeholder")}
            required
            maxLength={255}
            value={competitor.domain}
            onChange={(event) =>
              onChange({ ...competitor, domain: event.target.value, notes: "" })
            }
          />
        ) : (
          <span className="o-setup-muted">{competitor.domain}</span>
        )}
      </td>
      <td className="w-20">
        <div className="flex items-center justify-end gap-1">
          <Btn
            variant="quiet"
            size="sm"
            className="o-icon-btn"
            aria-label={
              editing
                ? t("context.website_setup.competitor_done_aria")
                : t("context.website_setup.competitor_edit_aria", {
                    name: competitor.name,
                  })
            }
            disabled={
              editing && (!competitor.name.trim() || !competitor.domain.trim())
            }
            onClick={onEdit}
          >
            {editing ? (
              <CheckIcon aria-hidden />
            ) : (
              <PencilSimpleIcon aria-hidden />
            )}
          </Btn>
          <Btn
            variant="quiet"
            size="sm"
            className="o-icon-btn"
            aria-label={t("context.website_setup.competitor_remove_aria", {
              name: displayName,
            })}
            onClick={onRemove}
          >
            <TrashIcon aria-hidden />
          </Btn>
        </div>
      </td>
    </tr>
  );
}
