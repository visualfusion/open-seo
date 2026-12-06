import type { ComponentProps } from "react";
import { CopyButton } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";

/** Copies a prompt for an AI coding agent, built from the audit's issues. */
export function CopyPromptButton({
  build,
  ...props
}: { build: () => Promise<string> } & Pick<
  ComponentProps<typeof CopyButton>,
  "variant" | "className" | "title" | "ariaLabel"
>) {
  const { t } = useLocale();
  return (
    <CopyButton
      value={build}
      label={t("audit.details.optic.copy_prompt")}
      successMessage={t("audit.details.optic.prompt_copied")}
      loadFailed={t("audit.details.optic.prompt_load_failed")}
      {...props}
    />
  );
}
