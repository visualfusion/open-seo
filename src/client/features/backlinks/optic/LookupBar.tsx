import { useEffect, useState } from "react";
import { useForm, useStore } from "@tanstack/react-form";
import {
  CheckIcon,
  CaretDownIcon,
  InfoIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react";
import { SCOPE_ICONS } from "@/client/features/domain/components/ScopePicker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import {
  createFormValidationErrors,
  getFieldError,
  shouldValidateFieldOnChange,
} from "@/client/lib/forms";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import {
  defaultScopeForInput,
  parseBacklinksTarget,
  RESEARCH_SCOPES,
  RESEARCH_SCOPE_EXAMPLES,
  type ResearchScope,
} from "@/shared/researchScope";

type Draft = { target: string; scope: ResearchScope };

function validate(
  value: Draft,
  validateUntouched: boolean,
  validateFormat = false,
) {
  if (!value.target.trim()) {
    if (!validateUntouched) return null;
    return createFormValidationErrors({
      fields: { target: getTranslation("backlinks.target_validation_error") },
    });
  }
  if (validateFormat) {
    const parsed = parseBacklinksTarget(value.target, value.scope);
    if (!parsed.ok) {
      return createFormValidationErrors({ fields: { target: parsed.message } });
    }
  }
  return null;
}

/**
 * The lookup bar: thick glass across the content, like the keyword search.
 * Domain or URL · scope · Search. The scope follows what is typed (a path
 * means a subfolder) until it's picked by hand.
 */
export function LookupBar({
  initialValues,
  onSubmit,
  inputRef,
}: {
  initialValues: Draft;
  onSubmit: (values: Draft) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const { t } = useLocale();
  const [scopePicked, setScopePicked] = useState(false);
  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: ({ formApi, value }) =>
        validate(value, shouldValidateFieldOnChange(formApi, "target")),
      onSubmit: ({ value }) => validate(value, true, true),
    },
    onSubmit: ({ value }) =>
      onSubmit({ ...value, target: value.target.trim() }),
  });

  useEffect(() => {
    form.reset(initialValues);
    setScopePicked(false);
  }, [form, initialValues]);

  const error = useStore(form.store, (state) =>
    getFieldError(state.fieldMeta.target?.errors ?? []),
  );

  return (
    <form
      noValidate
      role="search"
      aria-label={t("backlinks.optic.lookup_aria")}
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div
        className="o-search o-lens o-thick o-cast"
        data-glass="search"
        data-invalid={error ? "" : undefined}
      >
        <form.Field name="target">
          {(field) => (
            <label className="o-q">
              <MagnifyingGlassIcon aria-hidden />
              <input
                ref={inputRef}
                className="bl-q-input"
                value={field.state.value}
                placeholder={t("backlinks.optic.input_placeholder")}
                aria-label={t("backlinks.input_aria_label")}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "bl-target-error" : undefined}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  field.handleChange(event.target.value);
                  if (!scopePicked) {
                    form.setFieldValue(
                      "scope",
                      defaultScopeForInput(event.target.value),
                    );
                  }
                }}
              />
            </label>
          )}
        </form.Field>
        <div className="o-search-tools">
          <span className="o-vsep" aria-hidden />
          <form.Field name="scope">
            {(field) => (
              <ScopeMenu
                value={field.state.value}
                onChange={(scope) => {
                  setScopePicked(true);
                  field.handleChange(scope);
                }}
              />
            )}
          </form.Field>
          <button type="submit" className="o-btn o-btn-primary">
            {t("common.search")}
          </button>
        </div>
      </div>
      {error ? (
        <p id="bl-target-error" role="alert" className="o-search-note o-bad">
          <InfoIcon aria-hidden />
          {error}
        </p>
      ) : null}
    </form>
  );
}

/** Which part of the site counts: the scope picker in the lookup bar. */
function ScopeMenu({
  value,
  onChange,
}: {
  value: ResearchScope;
  onChange: (scope: ResearchScope) => void;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const Icon = SCOPE_ICONS[value];
  const currentLabel = t(`domain.scopes.${value}`);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet bl-scope-btn"
            aria-label={t("domain.optic.scope_aria", { scope: currentLabel })}
          />
        }
      >
        <Icon aria-hidden />
        {currentLabel}
        <CaretDownIcon aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="o-pop o-area-backlinks bl-scope-pop gap-0"
      >
        <div className="o-pop-h">
          <b>{t("backlinks.optic.which_links_count")}</b>
          <span>{t("backlinks.optic.applies_next_search")}</span>
        </div>
        <div
          className="o-radio-list"
          role="radiogroup"
          aria-label={t("backlinks.optic.scope_label")}
        >
          {RESEARCH_SCOPES.map((scope) => {
            const ItemIcon = SCOPE_ICONS[scope];
            return (
              <button
                key={scope}
                type="button"
                role="radio"
                className="o-radio bl-scope-opt"
                aria-checked={scope === value}
                onClick={() => {
                  onChange(scope);
                  setOpen(false);
                }}
              >
                <ItemIcon className="bl-scope-ic" aria-hidden />
                <span>
                  <b>{t(`domain.scopes.${scope}`)}</b>
                  <small>
                    {t(`domain.scopes.${scope}_desc`)}
                    <span className="bl-example">
                      {RESEARCH_SCOPE_EXAMPLES[scope]}
                    </span>
                  </small>
                </span>
                <CheckIcon aria-hidden />
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
