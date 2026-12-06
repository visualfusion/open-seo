import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowClockwiseIcon,
  ChartBarIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Btn, ConfirmAction, Panel } from "@/client/components/optic";
import { SafeExternalLink } from "@/client/components/SafeExternalLink";
import { UmamiLoginForm } from "@/client/features/integrations/UmamiLoginForm";
import {
  loginLabel,
  SavedUmamiLogins,
  UmamiWebsiteSelect,
  type Website,
} from "@/client/features/integrations/UmamiPickers";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import {
  deleteUmamiInstance,
  disconnectUmami,
  getUmamiConnection,
  listUmamiWebsites,
  setUmamiWebsite,
} from "@/serverFunctions/umami";
import { UMAMI_SETUP_DOCS_URL } from "@/shared/umami";

const umamiConnectionQueryKey = (projectId: string) => [
  "umamiConnection",
  projectId,
];

type Step =
  | { kind: "idle" }
  | { kind: "add-login" }
  | { kind: "pick-website"; instanceId: string; websites: Website[] | null };

function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

/**
 * Connects one project to an Umami website: add (or reuse) an Umami login
 * saved for the organization, pick a website, change it, or disconnect.
 */
export function UmamiConnectionCard({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const titleId = React.useId();
  const queryKey = umamiConnectionQueryKey(projectId);
  const connectionQuery = useQuery({
    queryKey,
    queryFn: () => getUmamiConnection({ data: { projectId } }),
  });
  const connection = connectionQuery.data;
  const [step, setStep] = React.useState<Step>({ kind: "idle" });
  const [websiteId, setWebsiteId] = React.useState<string | null>(null);
  const [problem, setProblem] = React.useState<string | null>(null);
  const [removing, setRemoving] = React.useState<{
    id: string;
    label: string;
  } | null>(null);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      queryClient.invalidateQueries({ queryKey: ["dashboardUmamiReport"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboardActivation"] }),
    ]);

  const loadWebsitesMutation = useMutation({
    mutationFn: (instanceId: string) =>
      listUmamiWebsites({ data: { projectId, instanceId } }),
    onSuccess: (result, instanceId) => {
      if ("problem" in result) {
        setProblem(result.problem.message);
        return;
      }
      setStep({ kind: "pick-website", instanceId, websites: result.websites });
    },
  });

  const setWebsiteMutation = useMutation({
    mutationFn: (input: { instanceId: string; websiteId: string }) =>
      setUmamiWebsite({
        data: { projectId, ...input, timeZone: browserTimeZone() },
      }),
    onSuccess: async (result) => {
      if ("problem" in result) {
        setProblem(result.problem.message);
        return;
      }
      await refresh();
      setStep({ kind: "idle" });
      toast.success(t("integrations.details.umami_connected"));
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: () => disconnectUmami({ data: { projectId } }),
    onSuccess: refresh,
  });

  const deleteLoginMutation = useMutation({
    mutationFn: (instanceId: string) =>
      deleteUmamiInstance({ data: { projectId, instanceId } }),
    onSuccess: async () => {
      await refresh();
      setStep({ kind: "idle" });
      toast.success(t("integrations.details.umami_login_removed"));
    },
    onSettled: () => setRemoving(null),
  });

  const startPicking = (instanceId: string) => {
    setProblem(null);
    setWebsiteId(null);
    setStep({ kind: "pick-website", instanceId, websites: null });
    loadWebsitesMutation.mutate(instanceId);
  };

  const canManage = connection?.canManage === true;
  const instances = connection?.instances ?? [];
  const busy =
    loadWebsitesMutation.isPending ||
    setWebsiteMutation.isPending ||
    disconnectMutation.isPending ||
    deleteLoginMutation.isPending;
  const mutationError =
    loadWebsitesMutation.error ??
    setWebsiteMutation.error ??
    disconnectMutation.error ??
    deleteLoginMutation.error;
  // With no saved login there is nothing to pick, so the form opens directly.
  const showLoginForm =
    canManage &&
    (step.kind === "add-login" ||
      (step.kind === "idle" &&
        !connection?.connected &&
        instances.length === 0));

  return (
    <Panel className="o-ws-gcard" labelledBy={titleId}>
      <header className="o-ws-gcard-head">
        <ChartBarIcon className="o-ws-gcard-logo" aria-hidden />
        <h2 className="o-panel-title" id={titleId}>
          {t("umami.card_title")}
        </h2>
        {connection ? (
          <span
            className="o-ws-status"
            data-tone={connection.connected ? "ok" : undefined}
          >
            {connection.connected
              ? t("umami.status_connected")
              : t("umami.status_not_connected")}
          </span>
        ) : null}
      </header>
      <div className="o-ws-gcard-body">
        {connectionQuery.isPending ? (
          <div
            role="status"
            aria-label={t("integrations.details.loading_connection")}
            className="o-ws-gcard-wait"
          >
            <span className="o-ghost" style={{ width: "62%" }} />
            <span className="o-ghost" style={{ width: 120, height: 28 }} />
          </div>
        ) : !connection ? (
          <div className="o-ws-note o-ws-note-bad" role="alert">
            <span className="o-ws-note-text">
              {getStandardErrorMessage(
                connectionQuery.error,
                t("integrations.details.couldn_t_check_this_umami_connection"),
              )}
            </span>
            <span className="o-ws-note-action">
              <Btn
                variant="quiet"
                size="sm"
                icon={<ArrowClockwiseIcon aria-hidden />}
                pending={connectionQuery.isFetching}
                onClick={() => void connectionQuery.refetch()}
              >
                {t("ui.error_boundary.try_again")}
              </Btn>
            </span>
          </div>
        ) : !connection.encryptionConfigured ? (
          <UmamiEncryptionWarning />
        ) : (
          <fieldset disabled={busy} className="space-y-4">
            {connection.connected && step.kind === "idle" ? (
              <>
                <div className="o-ws-gcard-prop">
                  <p className="o-ws-gcard-prop-name">
                    {connection.websiteName}
                  </p>
                  <p className="o-ws-gcard-prop-meta">
                    {[
                      connection.websiteDomain,
                      instances.find((i) => i.id === connection.instanceId)
                        ?.baseUrl,
                      connection.timeZone,
                    ]
                      .filter(Boolean)
                      .map((item, index) => (
                        <span key={index}>{item}</span>
                      ))}
                  </p>
                </div>
                {canManage ? (
                  <div className="o-ws-gcard-actions">
                    <Btn
                      variant="quiet"
                      size="sm"
                      className="o-ws-quiet-danger"
                      pending={disconnectMutation.isPending}
                      onClick={() => disconnectMutation.mutate()}
                    >
                      {disconnectMutation.isPending
                        ? t("umami.disconnecting")
                        : t("umami.disconnect_project")}
                    </Btn>
                    <Btn
                      size="sm"
                      onClick={() =>
                        connection.instanceId &&
                        startPicking(connection.instanceId)
                      }
                    >
                      {t("umami.change_website")}
                    </Btn>
                  </div>
                ) : null}
              </>
            ) : null}

            {step.kind === "pick-website" ? (
              <div className="space-y-3">
                <UmamiWebsiteSelect
                  websites={step.websites}
                  value={websiteId}
                  onChange={setWebsiteId}
                />
                <div className="o-ws-gcard-actions">
                  <Btn
                    variant="quiet"
                    size="sm"
                    onClick={() => {
                      setProblem(null);
                      setStep({ kind: "idle" });
                    }}
                  >
                    {t("umami.cancel")}
                  </Btn>
                  <Btn
                    variant="primary"
                    size="sm"
                    disabled={!websiteId}
                    pending={setWebsiteMutation.isPending}
                    onClick={() =>
                      websiteId &&
                      setWebsiteMutation.mutate({
                        instanceId: step.instanceId,
                        websiteId,
                      })
                    }
                  >
                    {setWebsiteMutation.isPending
                      ? t("umami.saving")
                      : t("umami.use_this_website")}
                  </Btn>
                </div>
              </div>
            ) : null}

            {showLoginForm ? (
              <div className="space-y-3">
                <p className="o-ws-gcard-desc">{t("umami.description")}</p>
                <UmamiLoginForm
                  projectId={projectId}
                  onSaved={async (result) => {
                    setProblem(null);
                    setWebsiteId(null);
                    await queryClient.invalidateQueries({ queryKey });
                    setStep({
                      kind: "pick-website",
                      instanceId: result.instance.id,
                      websites: result.websites,
                    });
                  }}
                />
                {step.kind === "add-login" ? (
                  <Btn
                    variant="quiet"
                    size="sm"
                    onClick={() => setStep({ kind: "idle" })}
                  >
                    {t("umami.cancel")}
                  </Btn>
                ) : null}
              </div>
            ) : null}

            {canManage && step.kind === "idle" && instances.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[13px] font-medium text-(--o-ink)">
                  {t("umami.saved_logins")}
                </p>
                <SavedUmamiLogins
                  instances={instances}
                  onChoose={startPicking}
                  onRemove={(instance) =>
                    setRemoving({
                      id: instance.id,
                      label: loginLabel(instance),
                    })
                  }
                />
                <Btn
                  variant="secondary"
                  size="sm"
                  onClick={() => setStep({ kind: "add-login" })}
                >
                  {t("umami.add_another_login")}
                </Btn>
              </div>
            ) : null}
          </fieldset>
        )}

        {problem ? (
          <div className="o-ws-note o-ws-note-bad" role="alert">
            <span className="o-ws-note-text">{problem}</span>
          </div>
        ) : mutationError ? (
          <div className="o-ws-note o-ws-note-bad" role="alert">
            <span className="o-ws-note-text">
              {getStandardErrorMessage(mutationError)}
            </span>
          </div>
        ) : null}

        {connection && !canManage ? (
          <p className="o-ws-gcard-hint">
            {t("integrations.details.ask_an_owner_or_admin_connection")}
          </p>
        ) : null}
      </div>

      {removing ? (
        <ConfirmAction
          title={t("umami.remove_login_title", { label: removing.label })}
          confirmLabel={t("umami.remove_login_confirm")}
          pending={deleteLoginMutation.isPending}
          onClose={() => setRemoving(null)}
          onConfirm={() => deleteLoginMutation.mutate(removing.id)}
        >
          {t("umami.remove_login_warning")}
        </ConfirmAction>
      ) : null}
    </Panel>
  );
}

function UmamiEncryptionWarning() {
  const { t } = useLocale();
  return (
    <div className="o-ws-note o-ws-note-warn">
      <WarningIcon aria-hidden />
      <div className="o-ws-note-text">
        <p>
          <b>{t("umami.credential_encryption_not_configured")}.</b>{" "}
          {t("umami.credential_encryption_desc")}
        </p>
        <p>
          <SafeExternalLink
            url={UMAMI_SETUP_DOCS_URL}
            label={t("umami.open_setup_guide")}
            className="o-ws-ext"
          />
        </p>
      </div>
    </div>
  );
}
