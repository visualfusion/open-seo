import type { ReactNode } from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { Seg } from "@/client/components/optic";
import {
  DropdownMenuLabel,
  DropdownMenuGroup,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/client/components/ui/dropdown-menu";
import { type ThemePreference, useThemePreference } from "@/client/lib/theme";
import { useLocale } from "@/client/lib/i18n";

const THEME_OPTIONS: {
  value: ThemePreference;
  labelKey: string;
  icon: ReactNode;
}[] = [
  { value: "system", labelKey: "common.system", icon: <MonitorIcon /> },
  { value: "light", labelKey: "common.light", icon: <SunIcon /> },
  { value: "dark", labelKey: "common.dark", icon: <MoonIcon /> },
];

/** System / Light / Dark segmented radio for the account menu. */
export function ThemePreferenceRadio() {
  const { t } = useLocale();
  const { themePreference, setThemePreference } = useThemePreference();

  return (
    <Seg
      size="sm"
      label={t("common.theme")}
      value={themePreference}
      onChange={setThemePreference}
      options={THEME_OPTIONS.map(({ value, labelKey, icon }) => {
        const label = t(labelKey);
        return {
          value,
          label: (
            <span title={label} className="flex items-center [&_svg]:size-4">
              {icon}
              <span className="sr-only">{label}</span>
            </span>
          ),
        };
      })}
    />
  );
}

export function ThemePreferenceDropdownItems() {
  const { t } = useLocale();
  const { themePreference, setThemePreference } = useThemePreference();

  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>{t("common.theme")}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={themePreference}
        onValueChange={(value) => {
          const option = THEME_OPTIONS.find((item) => item.value === value);
          if (option) setThemePreference(option.value);
        }}
      >
        {THEME_OPTIONS.map(({ value, labelKey, icon }) => (
          <DropdownMenuRadioItem key={value} value={value}>
            {icon} {t(labelKey)}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuGroup>
  );
}
