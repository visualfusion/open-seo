import {
  CaretDownIcon,
  FolderOpenIcon,
  GlobeIcon,
} from "@phosphor-icons/react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { useStore } from "@tanstack/react-form";
import { SelectContent, SelectItem } from "@/client/components/ui/select";
import { useLocale } from "@/client/lib/i18n";
import { AUDIT_CRAWL_SCOPES, type AuditCrawlScope } from "@/shared/audit-scope";
import { RESEARCH_SCOPE_EXAMPLES } from "@/shared/researchScope";
import type { useLaunchController } from "./useLaunchController";

type Controller = ReturnType<typeof useLaunchController>;

const AUDIT_SCOPE_ICONS: Record<AuditCrawlScope, typeof GlobeIcon> = {
  domain: GlobeIcon,
  subfolder: FolderOpenIcon,
};

/** What part of the site an audit crawls, matching Domain Overview's scope menu. */
export function AuditScopePicker({ controller }: { controller: Controller }) {
  const { t } = useLocale();
  const { launchForm, setScope } = controller;
  const value = useStore(launchForm.store, (state) => state.values.scope);
  const Icon = AUDIT_SCOPE_ICONS[value];
  const scopeItems = AUDIT_CRAWL_SCOPES.map((scope) => ({
    value: scope,
    label: t(`domain.scopes.${scope}`),
  }));
  const currentLabel = t(`domain.scopes.${value}`);
  const currentDescription = t(`domain.scopes.${value}_desc`);

  return (
    <SelectPrimitive.Root
      items={scopeItems}
      value={value}
      onValueChange={(scope) => {
        if (scope != null) setScope(scope);
      }}
    >
      <SelectPrimitive.Trigger
        className="o-btn o-btn-quiet o-audit-scope"
        aria-label={t("audit.details.optic.crawl_scope_aria", {
          scope: currentLabel,
        })}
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
        className="o-area-audit-pop o-audit-scope-menu"
      >
        {AUDIT_CRAWL_SCOPES.map((scope) => {
          const ItemIcon = AUDIT_SCOPE_ICONS[scope];
          return (
            <SelectItem key={scope} value={scope}>
              <ItemIcon aria-hidden />
              <span className="o-audit-scope-text">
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
