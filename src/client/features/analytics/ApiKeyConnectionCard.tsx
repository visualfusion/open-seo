import { useId, useState, type ComponentType, type ReactNode } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { ArrowClockwiseIcon, WarningIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Btn, ConfirmAction, Panel } from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import {
  ANALYTICS_PROVIDER_LABELS,
  type ApiKeyAnalyticsProvider,
} from "@/shared/analytics";

/** What an API-key provider's connection query returns. */
type ApiKeyConnection = {
  connected: boolean;
  canManage: boolean;
  /** Behind an Every App gateway, which holds the key. */
  keyOnGateway: boolean;
  /** The gateway holds a key, or this install can encrypt one. */
  ready: boolean;
  host: string | null;
  siteName: string | null;
  apiKeyHint: string | null;
};

/** A provider's setup steps: from the address and key to a saved site. */
export type ApiKeySetupProps = {
  projectId: string;
  keyOnGateway: boolean;
  /** A button beside the first step's own, such as Cancel or Back. */
  secondaryAction?: ReactNode;
  onConnected: () => void;
};

/** Queries to refresh after the project's analytics source changes. */
const analyticsDependentKeys = (projectId: string) => [
  ["analyticsSources", projectId],
  ["dashboardActivation", projectId],
  ["dashboardAnalyticsReport", projectId],
];

/**
 * Connects one project to a site of an API-key analytics provider: set it
 * up, see what's saved, change it, or disconnect.
 */
export function ApiKeyConnectionCard({
  provider,
  Logo,
  connectionOptions,
  disconnect,
  gatewaySettings,
  Setup,
  projectId,
  secondaryAction,
  startEditing = false,
  onDone,
  bare,
}: {
  provider: ApiKeyAnalyticsProvider;
  Logo: ComponentType<{ className?: string }>;
  connectionOptions: (
    projectId: string,
  ) => UseQueryOptions<ApiKeyConnection, Error, ApiKeyConnection, string[]>;
  disconnect: (projectId: string) => Promise<unknown>;
  /** The gateway settings this provider needs: its key, and any host. */
  gatewaySettings: string[];
  Setup: ComponentType<ApiKeySetupProps>;
  projectId: string;
  /** Opens straight into changing the saved connection. */
  startEditing?: boolean;
  /** Called once a site is saved, or a change is cancelled. */
  onDone?: () => void;
  /** Only the body, for a dialog that gives its own title. */
  bare?: boolean;
  /** A button beside the setup form's own, such as going back to the provider choice. */
  secondaryAction?: ReactNode;
}) {
  const { t } = useLocale();
  const { name } = ANALYTICS_PROVIDER_LABELS[provider];
  const queryClient = useQueryClient();
  const options = connectionOptions(projectId);
  const connectionQuery = useQuery(options);
  const connection = connectionQuery.data;
  const [editing, setEditing] = useState(startEditing);
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);
  const titleId = useId();

  const afterChange = () => {
    for (const queryKey of [
      ...analyticsDependentKeys(projectId),
      options.queryKey,
    ])
      void queryClient.invalidateQueries({ queryKey });
    setEditing(false);
  };
  const disconnectMutation = useMutation({
    meta: { errorToast: false },
    mutationFn: () => disconnect(projectId),
    onSuccess: () => {
      toast.success(t("analytics.connection.disconnected_toast", { name }));
      setConfirmingDisconnect(false);
      afterChange();
    },
  });

  const connected = Boolean(connection?.connected);
  const canManage = connection?.canManage === true;
  const showSetup = !connected || editing;

  const body = (
    <div className="o-ws-gcard-body">
      {connectionQuery.isPending ? (
        <div
          role="status"
          aria-label={t("analytics.connection.loading")}
          className="o-ws-gcard-wait"
        >
          <span className="o-ghost" style={{ width: "62%" }} />
          <span className="o-ghost" style={{ width: 120, height: 28 }} />
        </div>
      ) : connectionQuery.isError ? (
        <div className="o-ws-note o-ws-note-bad" role="alert">
          <span className="o-ws-note-text">
            {getStandardErrorMessage(
              connectionQuery.error,
              t("analytics.connection.check_error"),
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
              {t("analytics.common.retry")}
            </Btn>
          </span>
        </div>
      ) : !connection?.ready ? (
        connection?.keyOnGateway ? (
          <SetupWarning
            title={t("analytics.connection.gateway_not_set_up_title", { name })}
          >
            {t("analytics.connection.gateway_not_set_up_body_prefix", { name })}{" "}
            <code>pnpm everyapp secret set {gatewaySettings.join(" ")}</code>.
          </SetupWarning>
        ) : (
          <SetupWarning title={t("analytics.connection.secret_not_set_title")}>
            {t("analytics.connection.secret_not_set_body", { name })}
          </SetupWarning>
        )
      ) : !canManage ? (
        <>
          {connected ? <ConnectedSummary connection={connection} /> : null}
          <p className="o-ws-gcard-hint">
            {connected
              ? t("analytics.connection.ask_admin_change", { name })
              : t("analytics.connection.ask_admin_connect", { name })}
          </p>
        </>
      ) : showSetup ? (
        <Setup
          projectId={projectId}
          keyOnGateway={connection.keyOnGateway}
          onConnected={() => {
            toast.success(t("analytics.connection.connected_toast", { name }));
            afterChange();
            onDone?.();
          }}
          secondaryAction={
            editing ? (
              <Btn
                variant="quiet"
                onClick={() => {
                  setEditing(false);
                  onDone?.();
                }}
              >
                {t("analytics.common.cancel")}
              </Btn>
            ) : (
              secondaryAction
            )
          }
        />
      ) : (
        <>
          <ConnectedSummary connection={connection} />
          <div className="o-ws-gcard-actions">
            <Btn
              variant="quiet"
              size="sm"
              className="o-ws-quiet-danger"
              onClick={() => {
                disconnectMutation.reset();
                setConfirmingDisconnect(true);
              }}
            >
              {t(`analytics.providers.${provider}.disconnect_site`)}
            </Btn>
            <Btn size="sm" onClick={() => setEditing(true)}>
              {connection.keyOnGateway
                ? t(`analytics.providers.${provider}.change_site`)
                : t(`analytics.providers.${provider}.change_site_or_key`)}
            </Btn>
          </div>
        </>
      )}
      {secondaryAction &&
      !connectionQuery.isPending &&
      (connectionQuery.isError || !connection?.ready || !canManage) ? (
        <div className="o-ws-gcard-actions">{secondaryAction}</div>
      ) : null}
    </div>
  );
  const confirm = confirmingDisconnect ? (
    <ConfirmAction
      title={t("analytics.connection.disconnect_title", { name })}
      confirmLabel={t("analytics.connection.disconnect_confirm")}
      pending={disconnectMutation.isPending}
      onClose={() => setConfirmingDisconnect(false)}
      onConfirm={() => disconnectMutation.mutate()}
      extra={
        disconnectMutation.error ? (
          <p role="alert" className="o-ws-hint o-ws-error">
            {getStandardErrorMessage(disconnectMutation.error)}
          </p>
        ) : null
      }
    >
      {t("analytics.connection.disconnect_body", { name })}
    </ConfirmAction>
  ) : null;

  if (bare)
    return (
      <div className="o-ws-gcard o-ws-gcard-bare">
        {body}
        {confirm}
      </div>
    );
  return (
    <Panel className="o-ws-gcard" labelledBy={titleId}>
      <header className="o-ws-gcard-head">
        <Logo className="o-ws-gcard-logo" />
        <h2 className="o-panel-title" id={titleId}>
          {name}
        </h2>
        {connectionQuery.isSuccess && connected ? (
          <span className="o-ws-status" data-tone="ok">
            {t("analytics.connection.connected_badge")}
          </span>
        ) : null}
      </header>
      {body}
      {confirm}
    </Panel>
  );
}

function ConnectedSummary({ connection }: { connection: ApiKeyConnection }) {
  const { t } = useLocale();
  return (
    <div className="o-ws-gcard-prop">
      <p className="o-ws-gcard-prop-name">{connection.siteName}</p>
      <p className="o-ws-gcard-prop-meta">
        <span>{connection.host}</span>
        {connection.apiKeyHint ? (
          <span>
            {t("analytics.connection.key_ending", {
              hint: connection.apiKeyHint,
            })}
          </span>
        ) : null}
      </p>
    </div>
  );
}

function SetupWarning({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="o-ws-note o-ws-note-warn">
      <WarningIcon aria-hidden />
      <div className="o-ws-note-text">
        <p>
          <b>{title}</b> {children}
        </p>
      </div>
    </div>
  );
}
