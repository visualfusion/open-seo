import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { TrashIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import {
  Btn,
  ConfirmAction,
  DataGrid,
  type GridColumn,
} from "@/client/components/optic";
import {
  CrawlerAccessForm,
  crawlerCredentialsQueryKey,
} from "@/client/features/crawler-access/CrawlerAccessForm";
import {
  deleteCrawlerCredential,
  listCrawlerCredentials,
} from "@/serverFunctions/crawlerAccess";
import { isCrawlerAccessExpired } from "@/shared/crawler-access";
import { getCurrentLocale, useLocale } from "@/client/lib/i18n";
import { LoadError, Section } from "./optic/layout";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(getCurrentLocale());

type Credential = Awaited<ReturnType<typeof listCrawlerCredentials>>[number];

/**
 * Shopify crawler-access signatures saved on this project. The audit crawler
 * replays them per host, and other projects in the organization that audit
 * the same host pick them up too.
 */
export function CrawlerAccessSettings({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<Credential | null>(null);
  const columns: GridColumn<Credential>[] = [
    {
      id: "host",
      header: t("settings.crawler_access.table.domain"),
      width: "minmax(180px, 1fr)",
      cell: (credential) => (
        <span className="o-ws-mono">{credential.host}</span>
      ),
    },
    {
      id: "type",
      header: t("settings.crawler_access.table.type"),
      width: "150px",
      hideBelow: 560,
      cell: () => (
        <span className="o-ws-muted">
          {t("settings.crawler_access.table.type_shopify")}
        </span>
      ),
    },
    {
      id: "added",
      header: t("settings.crawler_access.table.added"),
      width: "110px",
      hideBelow: 640,
      cell: (credential) => (
        <span className="o-ws-muted">{formatDate(credential.createdAt)}</span>
      ),
    },
    {
      id: "expires",
      header: t("settings.crawler_access.table.expires"),
      width: "150px",
      cell: (credential) =>
        isCrawlerAccessExpired(credential.expiresAt) ? (
          <span className="o-ws-status" data-tone="bad">
            {t("settings.crawler_access.table.expired")}
            {credential.expiresAt ? ` ${formatDate(credential.expiresAt)}` : ""}
          </span>
        ) : (
          <span className="o-ws-muted">
            {credential.expiresAt
              ? formatDate(credential.expiresAt)
              : t("settings.crawler_access.table.unknown")}
          </span>
        ),
    },
  ];

  const credentialsQuery = useQuery({
    queryKey: crawlerCredentialsQueryKey,
    queryFn: () => listCrawlerCredentials(),
    select: (rows) => rows.filter((row) => row.projectId === projectId),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCrawlerCredential({ data: { id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: crawlerCredentialsQueryKey,
      });
      setRemoving(null);
      toast.success(t("settings.crawler_access.table.remove_success"));
    },
  });

  const credentials = credentialsQuery.data ?? [];
  const hasBody =
    isAdding || credentialsQuery.isError || credentials.length > 0;

  return (
    <Section
      title={t("settings.crawler_access.title")}
      description={t("settings.details.shopify_desc_short")}
      actions={
        <Btn size="sm" onClick={() => setIsAdding((value) => !value)}>
          {isAdding
            ? t("settings.crawler_access.cancel")
            : t("settings.crawler_access.connect")}
        </Btn>
      }
      flush
    >
      {hasBody ? (
        <>
          {isAdding ? (
            <div className="o-ws-shopify-form">
              <p className="o-ws-muted">{t("settings.crawler_access.desc")}</p>
              <CrawlerAccessForm
                projectId={projectId}
                initialHost=""
                onSaved={() => setIsAdding(false)}
              />
            </div>
          ) : null}
          {credentialsQuery.isError ? (
            <LoadError
              error={credentialsQuery.error}
              fallback={t("settings.crawler_access.error_loading")}
              onRetry={() => void credentialsQuery.refetch()}
              retrying={credentialsQuery.isFetching}
            />
          ) : credentials.length > 0 ? (
            <DataGrid
              label={t("settings.details.shopify_table_label")}
              columns={columns}
              rows={credentials}
              getRowId={(credential) => credential.id}
              actionsWidth="48px"
              rowActions={(credential) => (
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn"
                  aria-label={t("settings.crawler_access.table.remove_label", {
                    host: credential.host,
                  })}
                  title={t("settings.details.remove_confirm_button")}
                  disabled={deleteMutation.isPending}
                  onClick={() => setRemoving(credential)}
                >
                  <TrashIcon aria-hidden />
                </button>
              )}
            />
          ) : null}
        </>
      ) : null}
      {removing ? (
        <ConfirmAction
          title={t("settings.details.remove_confirm_title", {
            host: removing.host,
          })}
          confirmLabel={t("settings.details.remove_confirm_button")}
          pending={deleteMutation.isPending}
          onClose={() => setRemoving(null)}
          onConfirm={() => deleteMutation.mutate(removing.id)}
        >
          {t("settings.details.remove_confirm_desc", { host: removing.host })}
        </ConfirmAction>
      ) : null}
    </Section>
  );
}
