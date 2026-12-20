/* eslint-disable max-lines -- provider list, connect dialog, and disconnect flow live together with i18n wiring */
import { useState, type ReactNode } from "react";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ArrowsLeftRightIcon,
  CaretRightIcon,
  ChartLineIcon,
  CheckCircleIcon,
  DotsThreeIcon,
  PlugsIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  Btn,
  ConfirmAction,
  DataGrid,
  GlassDialog,
  SectionMessage,
  type GridColumn,
} from "@/client/components/optic";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";
import { AnalyticsProviderCard } from "@/client/features/analytics/AnalyticsProviderCard";
import { ANALYTICS_PROVIDERS } from "@/client/features/analytics/analyticsProviders";
import { googlePickerPending } from "@/client/features/integrations/useGooglePickerResume";
import {
  GhostRows,
  LoadError,
  Section,
} from "@/client/features/settings/optic/layout";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import {
  ANALYTICS_PROVIDER_ORDER,
  AnalyticsProvider,
} from "@/shared/analytics";
import {
  getProjectAnalyticsSources,
  setActiveAnalyticsProvider,
} from "@/serverFunctions/analytics";

type Sources = Awaited<ReturnType<typeof getProjectAnalyticsSources>>;
type ConnectedSource = Sources["connected"][number];

/**
 * What the connect dialog shows: the provider choice (no provider yet), a
 * provider's setup, or a change to a saved connection.
 */
type DialogState = { provider: AnalyticsProvider | null; editing: boolean };

export const analyticsSourcesOptions = (projectId: string) =>
  queryOptions({
    queryKey: ["analyticsSources", projectId],
    queryFn: () => getProjectAnalyticsSources({ data: { projectId } }),
  });

/**
 * The project's connected analytics providers and which one is active, the
 * one the dashboard and agents read. Connecting and changing a provider happen
 * in a dialog.
 */
export function AnalyticsSettings({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const sourcesQuery = useQuery(analyticsSourcesOptions(projectId));
  // Back from Google's consent screen: reopen GA4's setup so its property
  // picker resumes.
  const [dialog, setDialog] = useState<DialogState | null>(() =>
    googlePickerPending("ga4", projectId)
      ? { provider: AnalyticsProvider.GoogleAnalytics, editing: false }
      : null,
  );
  const [disconnecting, setDisconnecting] = useState<AnalyticsProvider | null>(
    null,
  );

  const refresh = () => {
    for (const queryKey of [
      ["analyticsSources", projectId],
      ["dashboardActivation", projectId],
      ["dashboardAnalyticsReport", projectId],
      ...ANALYTICS_PROVIDER_ORDER.map((provider) =>
        ANALYTICS_PROVIDERS[provider].connectionQueryKey(projectId),
      ),
    ])
      void queryClient.invalidateQueries({ queryKey });
  };
  const activate = useMutation({
    mutationFn: (provider: AnalyticsProvider) =>
      setActiveAnalyticsProvider({ data: { projectId, provider } }),
    onSuccess: (_, provider) => {
      toast.success(
        t("analytics.settings.activated_toast", {
          name: ANALYTICS_PROVIDERS[provider].name,
        }),
      );
      refresh();
    },
  });
  const disconnect = useMutation({
    // Shown in the confirmation, which stays open on failure.
    meta: { errorToast: false },
    mutationFn: (provider: AnalyticsProvider) =>
      ANALYTICS_PROVIDERS[provider].disconnect(projectId),
    onSuccess: (_, provider) => {
      toast.success(
        t("analytics.settings.disconnected_toast", {
          name: ANALYTICS_PROVIDERS[provider].name,
        }),
      );
      setDisconnecting(null);
      refresh();
    },
  });

  const sources = sourcesQuery.data;
  const unconnected = ANALYTICS_PROVIDER_ORDER.filter(
    (provider) => !sources?.connected.some((s) => s.provider === provider),
  );
  // With one provider left there is nothing to choose.
  const openConnect = () =>
    setDialog({
      provider: unconnected.length === 1 ? unconnected[0] : null,
      editing: false,
    });
  const connectButton = (
    <Btn size="sm" icon={<PlusIcon aria-hidden />} onClick={openConnect}>
      {t("analytics.settings.connect_provider")}
    </Btn>
  );

  return (
    <Section
      id="analytics"
      title={t("analytics.settings.title")}
      flush
      className="o-ws-analytics"
      actions={
        sources?.canManage &&
        sources.connected.length > 0 &&
        unconnected.length > 0
          ? connectButton
          : null
      }
    >
      {sourcesQuery.isPending ? (
        <GhostRows rows={2} label={t("analytics.settings.loading")} />
      ) : sourcesQuery.isError ? (
        <LoadError
          error={sourcesQuery.error}
          fallback={t("analytics.settings.load_error")}
          onRetry={() => void sourcesQuery.refetch()}
          retrying={sourcesQuery.isFetching}
        />
      ) : sourcesQuery.data.connected.length === 0 ? (
        <SectionMessage
          compact
          icon={ChartLineIcon}
          title={t("analytics.settings.empty_title")}
          actions={sourcesQuery.data.canManage ? connectButton : null}
        >
          {t("analytics.settings.empty_desc")}
        </SectionMessage>
      ) : (
        <DataGrid
          label={t("analytics.settings.grid_label")}
          columns={providerColumns(sourcesQuery.data.active, t)}
          rows={sourcesQuery.data.connected}
          getRowId={(row) => row.provider}
          actionsWidth="48px"
          actionsVisible
          rowActions={(row) =>
            sourcesQuery.data.canManage ? (
              <ProviderMenu
                source={row}
                active={sourcesQuery.data.active === row.provider}
                activating={activate.isPending}
                onActivate={() => activate.mutate(row.provider)}
                onChange={() =>
                  setDialog({ provider: row.provider, editing: true })
                }
                onDisconnect={() => {
                  disconnect.reset();
                  setDisconnecting(row.provider);
                }}
              />
            ) : null
          }
        />
      )}
      {dialog ? (
        <ConnectDialog
          projectId={projectId}
          state={dialog}
          sources={sources}
          choices={unconnected}
          onChange={setDialog}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {disconnecting && sources ? (
        <ConfirmAction
          title={t("analytics.settings.disconnect_title", {
            name: ANALYTICS_PROVIDERS[disconnecting].name,
          })}
          confirmLabel={t("analytics.settings.disconnect_confirm")}
          pending={disconnect.isPending}
          onClose={() => setDisconnecting(null)}
          onConfirm={() => disconnect.mutate(disconnecting)}
          extra={
            disconnect.error ? (
              <p role="alert" className="o-ws-hint o-ws-error">
                {getStandardErrorMessage(disconnect.error)}
              </p>
            ) : null
          }
        >
          {disconnectNotice(disconnecting, sources, t)}
        </ConfirmAction>
      ) : null}
    </Section>
  );
}

function providerColumns(
  active: AnalyticsProvider | null,
  t: (key: string, params?: Record<string, string | number>) => string,
): GridColumn<ConnectedSource>[] {
  return [
    {
      id: "provider",
      header: t("analytics.settings.col_provider"),
      width: "minmax(200px, 1fr)",
      cell: ({ provider, name: connectedTo }) => {
        const { name, Logo } = ANALYTICS_PROVIDERS[provider];
        return (
          <span className="o-an-provider">
            <Logo className="o-an-provider-logo" aria-hidden />
            <span className="o-an-provider-text">
              <span className="o-an-provider-name">{name}</span>
              <span className="o-an-provider-detail">{connectedTo}</span>
            </span>
          </span>
        );
      },
    },
    {
      id: "status",
      header: t("analytics.settings.col_status"),
      width: "104px",
      cell: ({ provider }) =>
        active === provider ? (
          <span className="o-ws-status" data-tone="ok">
            {t("analytics.settings.status_active")}
          </span>
        ) : (
          <span className="o-ws-status">
            {t("analytics.settings.status_connected")}
          </span>
        ),
    },
  ];
}

function ProviderMenu({
  source,
  active,
  activating,
  onActivate,
  onChange,
  onDisconnect,
}: {
  source: ConnectedSource;
  active: boolean;
  activating: boolean;
  onActivate: () => void;
  onChange: () => void;
  /** Opens the disconnect confirmation. */
  onDisconnect: () => void;
}) {
  const { t } = useLocale();
  const { name, changeLabelKey } = ANALYTICS_PROVIDERS[source.provider];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm o-icon-btn"
            aria-label={t("analytics.settings.actions_for", { name })}
          />
        }
      >
        <DotsThreeIcon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        {active ? null : (
          <DropdownMenuItem disabled={activating} onClick={onActivate}>
            <CheckCircleIcon />
            {t("analytics.settings.make_active")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={onChange}>
          <ArrowsLeftRightIcon />
          {t(changeLabelKey)}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onDisconnect}>
          <PlugsIcon />
          {t("analytics.common.disconnect")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ConnectDialog({
  projectId,
  state,
  sources,
  choices,
  onChange,
  onClose,
}: {
  projectId: string;
  state: DialogState;
  sources: Sources | undefined;
  /** The providers not yet connected. */
  choices: AnalyticsProvider[];
  onChange: (state: DialogState) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const { provider, editing } = state;
  const config = provider ? ANALYTICS_PROVIDERS[provider] : null;
  const connectedTo = sources?.connected.find(
    (s) => s.provider === provider,
  )?.name;
  // Setup reached from the choice goes back to it; otherwise it closes.
  const backToChoice = !editing && choices.length > 1;
  let body: ReactNode;
  if (provider) {
    body = (
      <AnalyticsProviderCard
        key={`${provider}:${editing}`}
        bare
        provider={provider}
        projectId={projectId}
        editing={editing}
        onBack={() =>
          backToChoice
            ? onChange({ provider: null, editing: false })
            : onClose()
        }
        backLabel={
          backToChoice
            ? t("analytics.common.back")
            : t("analytics.common.cancel")
        }
        onDone={onClose}
      />
    );
  } else {
    body = (
      <div className="o-an-choices">
        {choices.map((choice) => {
          const { name, Logo } = ANALYTICS_PROVIDERS[choice];
          return (
            <button
              key={choice}
              type="button"
              className="o-an-choice"
              onClick={() => onChange({ provider: choice, editing: false })}
            >
              <Logo className="o-an-provider-logo" aria-hidden />
              <span>{name}</span>
              <CaretRightIcon className="o-an-choice-caret" aria-hidden />
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <GlassDialog
      title={
        !config
          ? t("analytics.settings.dialog_title_pick")
          : editing
            ? t("analytics.settings.dialog_title_edit", {
                name: config.name,
                action: t(config.changeLabelKey),
              })
            : t("analytics.settings.dialog_title_connect", {
                name: config.name,
              })
      }
      description={
        editing
          ? t("analytics.settings.dialog_desc_edit", {
              target: connectedTo ?? "",
            })
          : undefined
      }
      closeButton={!provider}
      onClose={onClose}
    >
      {body}
    </GlassDialog>
  );
}

function disconnectNotice(
  provider: AnalyticsProvider,
  sources: Sources,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  const next = sources.connected.find((s) => s.provider !== provider);
  const stops = t("analytics.settings.disconnect_stops", {
    name: ANALYTICS_PROVIDERS[provider].name,
  });
  if (sources.active !== provider) return stops;
  return next
    ? t("analytics.settings.disconnect_next", {
        stops,
        next: ANALYTICS_PROVIDERS[next.provider].name,
      })
    : t("analytics.settings.disconnect_none", { stops });
}
