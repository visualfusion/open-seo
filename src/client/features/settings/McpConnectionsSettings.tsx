import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { TerminalWindowIcon, PlugsIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import {
  ConfirmAction,
  DataGrid,
  type GridColumn,
  SectionMessage,
} from "@/client/components/optic";
import { useOrganizations } from "@/client/features/settings/useOrganizations";
import { captureClientEvent } from "@/client/lib/posthog";
import { getCurrentLocale, useLocale } from "@/client/lib/i18n";
import {
  listMcpConnections,
  revokeMcpConnection,
} from "@/serverFunctions/mcp-connections";
import { GhostRows, LoadError, Section } from "./optic/layout";

type McpConnection = Awaited<ReturnType<typeof listMcpConnections>>[number];

export function McpConnectionsSettings() {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [disconnecting, setDisconnecting] = useState<McpConnection | null>(
    null,
  );
  const { hasMultiple: showOrganization, organizationName } =
    useOrganizations();

  const connectionsQuery = useQuery({
    queryKey: ["mcpConnections"],
    queryFn: () => listMcpConnections(),
  });

  const disconnectMutation = useMutation({
    mutationFn: (connection: McpConnection) =>
      revokeMcpConnection({
        data:
          connection.kind === "oauth"
            ? { kind: "oauth", grantId: connection.id }
            : {
                kind: "stripe",
                organizationId: connection.organizationId,
                stripeAccountId: connection.stripeAccountId,
              },
      }),
    onSuccess: (_, connection) => {
      captureClientEvent("mcp:connection_revoked", { kind: connection.kind });
      toast.success(t("settings.connected_agents_success"));
      setDisconnecting(null);
      void queryClient.invalidateQueries({ queryKey: ["mcpConnections"] });
    },
  });

  const dateLocale = getCurrentLocale();
  const columns: GridColumn<McpConnection>[] = [
    {
      id: "client",
      header: t("settings.connected_agents_client"),
      width: "minmax(180px, 1fr)",
      cell: (connection) => (
        <span className="o-ws-strong">{connection.clientName}</span>
      ),
    },
    ...(showOrganization
      ? [
          {
            id: "organization",
            header: t("settings.connected_agents_organization"),
            width: "minmax(140px, 0.8fr)",
            hideBelow: 560,
            cell: (connection: McpConnection) => (
              <span className="o-ws-muted">
                {organizationName(connection.organizationId) ?? "—"}
              </span>
            ),
          },
        ]
      : []),
    {
      id: "connected",
      header: t("settings.connected_agents_connected"),
      width: "120px",
      cell: (connection) => (
        <span className="o-ws-muted">
          {new Date(connection.createdAt).toLocaleDateString(dateLocale)}
        </span>
      ),
    },
  ];

  return (
    <Section
      title={t("settings.connected_agents_title")}
      count={connectionsQuery.data?.length || undefined}
      description={t("settings.connected_agents_desc")}
      flush
    >
      {connectionsQuery.isPending ? (
        <GhostRows rows={2} label={t("settings.details.loading_agents")} />
      ) : connectionsQuery.data === undefined ? (
        <LoadError
          error={connectionsQuery.error}
          fallback={t("settings.connected_agents_error")}
          onRetry={() => void connectionsQuery.refetch()}
          retrying={connectionsQuery.isFetching}
        />
      ) : connectionsQuery.data.length === 0 ? (
        <SectionMessage
          compact
          icon={TerminalWindowIcon}
          title={t("settings.connected_agents_empty")}
        >
          {t("settings.details.empty_agents_desc")}
        </SectionMessage>
      ) : (
        <DataGrid
          label={t("settings.connected_agents_title")}
          columns={columns}
          rows={connectionsQuery.data}
          getRowId={(connection) => connection.id}
          actionsWidth="48px"
          rowActions={(connection) => (
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm o-icon-btn o-ws-quiet-danger"
              aria-label={t("settings.details.disconnect_aria", {
                name: connection.clientName,
              })}
              title={t("settings.connected_agents_disconnect")}
              onClick={() => setDisconnecting(connection)}
            >
              <PlugsIcon aria-hidden />
            </button>
          )}
        />
      )}

      {disconnecting ? (
        <ConfirmAction
          title={t("settings.connected_agents_disconnect_title", {
            name: disconnecting.clientName,
          })}
          confirmLabel={t("settings.connected_agents_disconnect_confirm")}
          pending={disconnectMutation.isPending}
          onClose={() => setDisconnecting(null)}
          onConfirm={() => disconnectMutation.mutate(disconnecting)}
        >
          {disconnecting.kind === "oauth"
            ? t("settings.connected_agents_disconnect_warning")
            : t("settings.connected_agents_disconnect_stripe_warning")}
        </ConfirmAction>
      ) : null}
    </Section>
  );
}
