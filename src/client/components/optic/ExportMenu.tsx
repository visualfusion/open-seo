import {
  CaretDownIcon,
  CopyIcon,
  DownloadSimpleIcon,
  FileXlsIcon,
  TableIcon,
} from "@phosphor-icons/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";
import { useLocale } from "@/client/lib/i18n";

type Format = "csv" | "excel" | "sheets";

const FORMATS: Record<
  Format,
  { labelKey: string; icon: typeof DownloadSimpleIcon }
> = {
  csv: { labelKey: "ui.details.download_csv", icon: DownloadSimpleIcon },
  excel: { labelKey: "ui.details.download_for_excel", icon: FileXlsIcon },
  sheets: { labelKey: "ui.details.open_in_google_sheets", icon: TableIcon },
};

/**
 * The one export menu. The label names what is exported ("Export 149
 * keywords"); the trigger is a labelled secondary button in a panel head, a
 * quiet button in the selection dock, or an icon in a tight header.
 */
export function ExportMenu({
  label,
  onExport,
  formats = ["csv", "excel", "sheets"],
  onCopy,
  copyLabel,
  trigger = "button",
  disabled = false,
}: {
  label: string;
  onExport: (format: Format) => void;
  formats?: Format[];
  /** Adds a copy item under a separator. */
  onCopy?: () => void;
  copyLabel?: string;
  trigger?: "button" | "dock" | "icon";
  disabled?: boolean;
}) {
  const { t } = useLocale();
  const resolvedCopyLabel = copyLabel ?? t("ui.copy_button.copy");
  const triggerEl =
    trigger === "button" ? (
      <button type="button" className="o-btn o-btn-secondary o-sm" />
    ) : trigger === "dock" ? (
      <button type="button" className="o-btn o-btn-quiet" />
    ) : (
      <button
        type="button"
        className="o-btn o-btn-quiet o-sm o-icon-btn"
        aria-label={label}
      />
    );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger disabled={disabled} render={triggerEl}>
        <DownloadSimpleIcon aria-hidden />
        {trigger === "icon" ? null : (
          <span className={trigger === "dock" ? "o-t" : "o-export-label"}>
            {t("ui.export_menu.export")}
          </span>
        )}
        {trigger === "button" ? <CaretDownIcon aria-hidden /> : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={trigger === "dock" ? "top" : "bottom"}
        align={trigger === "dock" ? "center" : "end"}
        sideOffset={trigger === "dock" ? 12 : 8}
        className="w-60 p-1.5"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          {formats.map((format) => {
            const Icon = FORMATS[format].icon;
            return (
              <DropdownMenuItem key={format} onClick={() => onExport(format)}>
                <Icon aria-hidden />
                {t(FORMATS[format].labelKey)}
              </DropdownMenuItem>
            );
          })}
          {onCopy ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onCopy}>
                <CopyIcon aria-hidden />
                {resolvedCopyLabel}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
