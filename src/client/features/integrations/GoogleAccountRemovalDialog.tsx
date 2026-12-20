import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { Btn, GlassDialog } from "@/client/components/optic";
import {
  getGoogleAccountRemovalImpact,
  removeGoogleAccount,
} from "@/serverFunctions/googleAccounts";

export function GoogleAccountRemovalDialog({
  provider,
  accountId,
  label,
  onClose,
  onRemoved,
}: {
  provider: "gsc" | "ga4";
  accountId: string;
  label: string;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const impact = useQuery({
    queryKey: ["googleAccountRemovalImpact", provider, accountId],
    queryFn: () =>
      getGoogleAccountRemovalImpact({ data: { provider, accountId } }),
    staleTime: 0,
    gcTime: 0,
  });
  const removal = useMutation({
    meta: { errorToast: false },
    mutationFn: () =>
      removeGoogleAccount({ data: { provider, accountId, confirmed: true } }),
    onSuccess: async () => {
      const keys =
        provider === "gsc"
          ? [
              "gscConnection",
              "gscSites",
              "gscGrantStatus",
              "searchPerformance",
              "searchPerformanceOpportunities",
              "searchPerformanceTable",
              "dashboardGscReport",
              "dashboardGscOpportunities",
              "dashboardActivation",
              "seoWrapped",
            ]
          : [
              "ga4Connection",
              "ga4Properties",
              "analyticsSources",
              "dashboardAnalyticsReport",
              "dashboardActivation",
            ];
      await Promise.all(
        keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
      toast.success(t("integrations.details.google_account_removed"));
      onRemoved();
    },
  });
  const name =
    provider === "gsc"
      ? t("integrations.details.gsc_name")
      : t("integrations.details.ga4_name");
  return (
    <GlassDialog
      size="sm"
      title={t("integrations.details.remove_google_account")}
      description={t("integrations.details.remove_account_desc", { name })}
      busy={removal.isPending}
      onClose={onClose}
      actions={
        <>
          <Btn variant="quiet" disabled={removal.isPending} onClick={onClose}>
            {t("common.cancel")}
          </Btn>
          <Btn
            variant="destroy"
            disabled={
              !impact.isSuccess || impact.isFetching || removal.isPending
            }
            onClick={() => removal.mutate()}
          >
            {removal.isPending
              ? t("integrations.details.removing")
              : t("integrations.details.remove_account")}
          </Btn>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        <p className="break-all font-medium">{label}</p>
        {impact.isPending ? (
          <p role="status" className="text-muted-foreground">
            {t("integrations.details.checking_connected_projects")}
          </p>
        ) : impact.isError ? (
          <div role="alert" className="flex flex-wrap items-center gap-2">
            <p className="text-destructive">
              {t("integrations.details.couldn_t_check_connected_projects")}
            </p>
            <Btn
              variant="quiet"
              size="sm"
              onClick={() => void impact.refetch()}
            >
              {t("ui.error_boundary.try_again")}
            </Btn>
          </div>
        ) : impact.data.projectCount > 0 ? (
          <p className="font-medium">
            {impact.data.projectCount === 1
              ? t("integrations.details.disconnect_project", { name })
              : t("integrations.details.disconnect_projects", {
                  name,
                  count: impact.data.projectCount,
                })}
          </p>
        ) : (
          <p className="text-muted-foreground">
            {t("integrations.details.no_projects_will_be_affected")}
          </p>
        )}
        {removal.isError ? (
          <p role="alert" className="text-destructive">
            {getStandardErrorMessage(removal.error)}
          </p>
        ) : null}
      </div>
    </GlassDialog>
  );
}
