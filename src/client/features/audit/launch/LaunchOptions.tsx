import { useId, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useStore } from "@tanstack/react-form";
import { CaretDownIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { fmtInt, Switch } from "@/client/components/optic";
import {
  clampMaxPagesInput,
  MIN_PAGES,
} from "@/client/features/audit/launch/types";
import type { useAuditFields } from "@/client/features/audit/launch/useLaunchController";
import { getFieldError } from "@/client/lib/forms";
import { useLocale } from "@/client/lib/i18n";
import {
  isEveryAppClientAuthMode,
  isHostedClientAuthMode,
} from "@/lib/auth-mode";
import {
  FREE_MAX_AUDIT_PAGES,
  PAID_MAX_AUDIT_PAGES,
} from "@/shared/audit-limits";
import { renderingEstimateText } from "@/shared/audit-rendering";
import { splitExcludePathsInput } from "@/shared/audit-exclude-paths";
import { SUBSCRIBE_ROUTE } from "@/shared/billing";

type Controller = ReturnType<typeof useAuditFields>;
type LaunchForm = Controller["launchForm"];

const PAGE_PRESETS = [10, 50, 100, 500, 1000, 5000];

export function PagesPicker({ controller }: { controller: Controller }) {
  const { t } = useLocale();
  const { launchForm, maxPagesLimit, commitMaxPagesInput } = controller;
  const inputId = useId();
  const value = useStore(
    launchForm.store,
    (state) => state.values.maxPagesInput,
  );
  const pages = clampMaxPagesInput(value, maxPagesLimit);
  const presets = PAGE_PRESETS.filter((preset) => preset <= maxPagesLimit);
  if (maxPagesLimit === FREE_MAX_AUDIT_PAGES && !presets.includes(25)) {
    presets.splice(1, 0, 25);
  }

  return (
    <Popover
      onOpenChange={(open) => {
        if (!open) commitMaxPagesInput();
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet"
            aria-label={t("audit.details.optic.pages_to_crawl_aria", {
              pages,
            })}
          />
        }
      >
        <span className="o-tnum">{fmtInt(pages)}</span>
        <span className="o-muted">{t("audit.details.optic.pages_unit")}</span>
        <CaretDownIcon aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="o-pop o-area-audit-pop gap-0"
      >
        <div className="o-pop-h">
          <b>{t("audit.details.optic.pages_to_crawl")}</b>
          <span>
            {t("audit.details.optic.pages_range", {
              min: fmtInt(MIN_PAGES),
              max: fmtInt(maxPagesLimit),
            })}
          </span>
        </div>
        <div className="o-pages-field">
          <label className="o-field" htmlFor={inputId}>
            <input
              id={inputId}
              type="text"
              inputMode="numeric"
              aria-label={t("audit.max_pages")}
              value={value}
              onChange={(event) => {
                const next = event.target.value;
                if (!/^\d*$/.test(next)) return;
                launchForm.setFieldValue("maxPagesInput", next);
                if (launchForm.state.errorMap.onSubmit) {
                  launchForm.setErrorMap({ onSubmit: undefined });
                }
              }}
              onBlur={commitMaxPagesInput}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitMaxPagesInput();
                }
              }}
            />
            <span className="o-unit">
              {t("audit.details.optic.pages_unit")}
            </span>
          </label>
          <div
            className="o-presets"
            role="group"
            aria-label={t("audit.details.optic.common_sizes_aria")}
          >
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                className="o-preset o-tnum"
                aria-pressed={pages === preset}
                onClick={() =>
                  launchForm.setFieldValue("maxPagesInput", String(preset))
                }
              >
                {fmtInt(preset)}
              </button>
            ))}
          </div>
          {maxPagesLimit < PAID_MAX_AUDIT_PAGES ? (
            <p className="o-pop-hint">
              <Link to={SUBSCRIBE_ROUTE} search={{ upgrade: true }}>
                {t("audit.upgrade")}
              </Link>
              {t("audit.details.optic.upgrade_crawl_up_to", {
                max: fmtInt(PAID_MAX_AUDIT_PAGES),
              })}
            </p>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Lighthouse, rendering and skipped paths. Most audits use none of them. */
export function LaunchOptions({ controller }: { controller: Controller }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const values = useStore(controller.launchForm.store, (s) => s.values);
  const changedCount = [
    values.runLighthouse,
    values.renderJavaScript,
    splitExcludePathsInput(values.excludePathsInput).length > 0,
  ].filter(Boolean).length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet"
            aria-label={
              changedCount > 0
                ? t("audit.details.optic.options_on_aria", {
                    count: changedCount,
                  })
                : t("audit.details.optic.options_aria")
            }
          />
        }
      >
        <SlidersHorizontalIcon aria-hidden />
        <span className="o-lbl">{t("audit.details.optic.options")}</span>
        {changedCount > 0 ? (
          <span className="o-badge">{changedCount}</span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="o-pop o-area-audit-pop o-options-pop gap-0"
      >
        <div className="o-pop-h">
          <b>{t("audit.details.optic.options_aria")}</b>
        </div>
        <AuditOptionFields controller={controller} />
      </PopoverContent>
    </Popover>
  );
}

export function AuditOptionFields({
  controller,
  canRunLighthouse = true,
}: {
  controller: Controller;
  canRunLighthouse?: boolean;
}) {
  const { t } = useLocale();
  const { launchForm } = controller;
  const id = useId();
  return (
    <>
      <launchForm.Field name="runLighthouse">
        {(field) => (
          <ToggleRow
            id={`${id}-lighthouse`}
            label={t("audit.details.optic.lighthouse_checks")}
            disabled={!canRunLighthouse && !field.state.value}
            help={
              canRunLighthouse
                ? t("audit.details.optic.lighthouse_checks_help")
                : t("audit.details.optic.lighthouse_connect_dataforseo")
            }
            checked={field.state.value}
            onChange={field.handleChange}
          />
        )}
      </launchForm.Field>
      <launchForm.Field name="renderJavaScript">
        {(field) => (
          <ToggleRow
            id={`${id}-render`}
            label={t("audit.render_javascript")}
            help={
              <RenderHelp
                canRender={controller.canRenderJavaScript}
                form={launchForm}
                maxPagesLimit={controller.maxPagesLimit}
              />
            }
            checked={field.state.value}
            disabled={!controller.canRenderJavaScript && !field.state.value}
            onChange={field.handleChange}
          />
        )}
      </launchForm.Field>
      <div className="o-pop-sep" />
      <ExcludePaths form={launchForm} />
    </>
  );
}
function RenderHelp({
  canRender,
  form,
  maxPagesLimit,
}: {
  canRender: boolean | undefined;
  form: LaunchForm;
  maxPagesLimit: number;
}) {
  const { t } = useLocale();
  const { renderJavaScript, maxPagesInput } = useStore(
    form.store,
    (state) => state.values,
  );
  if (canRender === false && isEveryAppClientAuthMode()) {
    return (
      <>
        {t("audit.details.optic.render_help_everyapp")}
        <code>pnpm everyapp secret set CONTEXT_API_KEY</code>.
      </>
    );
  }
  if (canRender === false) {
    return (
      <>
        {t("audit.details.optic.render_help_context_before")}
        <code>CONTEXT_API_KEY</code>
        {t("audit.details.optic.render_help_context_after")}
        <a
          href="https://github.com/every-app/open-seo/blob/main/docs/SELF_HOSTING_CLOUDFLARE_OPERATIONS.md#render-javascript-in-site-audits"
          target="_blank"
          rel="noreferrer"
        >
          {t("audit.setup_guide")}
        </a>
      </>
    );
  }
  return (
    <>
      {t("audit.details.optic.render_help_default")}
      {renderJavaScript && isHostedClientAuthMode()
        ? ` ${renderingEstimateText(clampMaxPagesInput(maxPagesInput, maxPagesLimit))}`
        : null}
    </>
  );
}

function ExcludePaths({ form }: { form: LaunchForm }) {
  const { t } = useLocale();
  const id = useId();
  return (
    <form.Field name="excludePathsInput">
      {(field) => {
        const error = getFieldError(field.state.meta.errors);
        return (
          <div className="o-exclude">
            <label className="o-pop-label" htmlFor={id}>
              {t("audit.details.optic.skip_these_paths")}
            </label>
            <textarea
              id={id}
              rows={3}
              className="o-textarea"
              placeholder={"/blog/\n/*/print"}
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${id}-hint`}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {error ? (
              <p className="o-pop-hint o-bad" role="alert">
                {error}
              </p>
            ) : null}
            <p className="o-pop-hint" id={`${id}-hint`}>
              {t("audit.details.optic.skip_paths_hint_1")}
              <code>/blog/</code>
              {t("audit.details.optic.skip_paths_hint_2")}
              <code>*</code>
              {t("audit.details.optic.skip_paths_hint_3")}
            </p>
          </div>
        );
      }}
    </form.Field>
  );
}

function ToggleRow({
  id,
  label,
  help,
  checked,
  disabled = false,
  onChange,
}: {
  id: string;
  label: string;
  help: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="o-toggle-row" data-disabled={disabled ? "" : undefined}>
      <span>
        <b id={`${id}-label`}>{label}</b>
        <small id={`${id}-help`}>{help}</small>
      </span>
      <Switch
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help`}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}
