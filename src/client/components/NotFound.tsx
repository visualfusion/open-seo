import { Link } from "@tanstack/react-router";
import { btnClass } from "@/client/components/optic";
import { StatusCard } from "@/client/components/StatusCard";
import { useLocale } from "@/client/lib/i18n";

export function NotFound() {
  const { t } = useLocale();
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <StatusCard
        title="404"
        actions={
          <Link to="/" className={btnClass("primary")}>
            {t("ui.details.home")}
          </Link>
        }
      >
        {t("ui.details.the_page_you_are_not_exist")}
      </StatusCard>
    </div>
  );
}
