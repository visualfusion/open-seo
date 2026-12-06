import { useState } from "react";
import { toast } from "sonner";
import { ChartLineIcon } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { GoogleConnectionCard } from "@/client/features/integrations/GoogleConnectionCard";
import { GoogleAnalyticsLogo } from "@/client/features/integrations/GoogleProductLogos";
import { googlePickerPending } from "@/client/features/integrations/useGooglePickerResume";
import { captureClientEvent } from "@/client/lib/posthog";
import { useLocale } from "@/client/lib/i18n";
import { dismissDashboardGa4Card } from "@/serverFunctions/dashboard";
import { Spinner } from "@/client/components/optic";
import { DashPanel } from "./parts";

export function Ga4ConnectCard({
  projectId,
  connected,
}: {
  projectId: string;
  connected: boolean;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  // Back from Google's consent screen, the person already said yes: open
  // the property picker instead of asking again.
  const [usesGa4, setUsesGa4] = useState(() =>
    googlePickerPending("ga4", projectId),
  );
  const dismissMutation = useMutation({
    mutationFn: () => dismissDashboardGa4Card({ data: { projectId } }),
    onSuccess: () => {
      toast.success(t("dashboard.details.use_another_analytics_provider"), {
        description: t("dashboard.details.connect_its_mcp_server_to_work"),
        duration: 10000,
      });
      void queryClient.invalidateQueries({
        queryKey: ["dashboardActivation", projectId],
      });
    },
  });
  const dismiss = () => {
    captureClientEvent("dashboard:ga4_dismiss");
    dismissMutation.mutate();
  };

  if (!connected && !usesGa4)
    return (
      <DashPanel
        id="traffic"
        title={t("dashboard.details.organic_traffic")}
        icon={<GoogleAnalyticsLogo className="size-4" />}
      >
        <div className="o-msg o-dash-fill">
          <span className="o-ic">
            <ChartLineIcon aria-hidden />
          </span>
          <h3>{t("dashboard.details.do_you_use_google_analytics_4")}</h3>
          <p>
            {t("dashboard.details.bring_your_organic_traffic_your_dashboard")}
          </p>
          <div className="o-actions">
            <button
              type="button"
              className="o-btn o-btn-primary o-sm"
              onClick={() => setUsesGa4(true)}
            >
              {t("dashboard.details.yes_connect_ga4")}
            </button>
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              disabled={dismissMutation.isPending}
              onClick={dismiss}
            >
              {dismissMutation.isPending ? <Spinner size="xs" /> : null}
              {t("dashboard.details.no")}
            </button>
          </div>
        </div>
      </DashPanel>
    );
  return (
    <div className="o-dash-connect">
      <GoogleConnectionCard
        provider="ga4"
        projectId={projectId}
        prominent
        onDismiss={connected ? undefined : dismiss}
        dismissing={dismissMutation.isPending}
      />
    </div>
  );
}
