import { Seg } from "@/client/components/optic";
import { useLocale, type Locale } from "@/client/lib/i18n";

const LANGUAGE_OPTIONS: {
  value: Locale;
  shortLabel: string;
  label: string;
}[] = [
  { value: "de", shortLabel: "DE", label: "Deutsch" },
  { value: "en", shortLabel: "EN", label: "English" },
];

/** Deutsch / English segmented radio toggle in Optic style. */
export function LanguagePreferenceRadio({
  showLabels = false,
  size,
}: {
  showLabels?: boolean;
  size?: "sm";
} = {}) {
  const { locale, setLocale, t } = useLocale();

  return (
    <Seg
      size={size}
      label={t("settings.language")}
      value={locale}
      onChange={setLocale}
      options={LANGUAGE_OPTIONS.map(({ value, shortLabel, label }) => ({
        value,
        label: showLabels ? (
          <span className="o-ws-seg-opt">
            <span className="text-[11px] font-semibold uppercase leading-none">
              {shortLabel}
            </span>
            {label}
          </span>
        ) : (
          <span title={label} className="text-[11px] font-semibold uppercase">
            {shortLabel}
          </span>
        ),
      }))}
    />
  );
}
