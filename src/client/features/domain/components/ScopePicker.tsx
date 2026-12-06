import { Select as SelectPrimitive } from "@base-ui/react/select";
import {
  CaretDownIcon,
  FileIcon,
  FolderOpenIcon,
  GlobeIcon,
  StackIcon,
} from "@phosphor-icons/react";
import { SelectContent, SelectItem } from "@/client/components/ui/select";
import { useLocale } from "@/client/lib/i18n";
import {
  RESEARCH_SCOPES,
  RESEARCH_SCOPE_EXAMPLES,
  type ResearchScope,
} from "@/shared/researchScope";

/** One icon per scope, from the widest (every subdomain) to one page. */
export const SCOPE_ICONS: Record<ResearchScope, typeof GlobeIcon> = {
  subdomains: StackIcon,
  domain: GlobeIcon,
  subfolder: FolderOpenIcon,
  exact_url: FileIcon,
};

/**
 * What part of the site a lookup covers, as a quiet button in the search bar.
 * Each option says what it covers and shows the pattern it matches.
 */
export function ScopePicker({
  value,
  onChange,
}: {
  value: ResearchScope;
  onChange: (scope: ResearchScope) => void;
}) {
  const { t } = useLocale();
  const Icon = SCOPE_ICONS[value];
  const items = RESEARCH_SCOPES.map((scope) => ({
    value: scope,
    label: t(`domain.scopes.${scope}`),
  }));
  const currentLabel = t(`domain.scopes.${value}`);
  const currentDescription = t(`domain.scopes.${value}_desc`);

  return (
    <SelectPrimitive.Root
      items={items}
      value={value}
      onValueChange={(scope) => {
        if (scope != null) onChange(scope);
      }}
    >
      <SelectPrimitive.Trigger
        className="o-btn o-btn-quiet o-dom-scope"
        aria-label={t("domain.optic.scope_aria", { scope: currentLabel })}
        title={currentDescription}
      >
        <Icon aria-hidden />
        {currentLabel}
        <CaretDownIcon aria-hidden />
      </SelectPrimitive.Trigger>
      <SelectContent
        align="end"
        alignItemWithTrigger={false}
        sideOffset={10}
        className="o-area-domain o-dom-scope-menu"
      >
        {RESEARCH_SCOPES.map((scope) => {
          const ItemIcon = SCOPE_ICONS[scope];
          return (
            <SelectItem key={scope} value={scope}>
              <ItemIcon aria-hidden />
              <span className="o-dom-scope-text">
                <b>{t(`domain.scopes.${scope}`)}</b>
                <small>{t(`domain.scopes.${scope}_desc`)}</small>
                <code>{RESEARCH_SCOPE_EXAMPLES[scope]}</code>
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </SelectPrimitive.Root>
  );
}
