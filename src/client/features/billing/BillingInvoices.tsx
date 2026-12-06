import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { useId, useMemo } from "react";
import { DownloadSimpleIcon, ReceiptIcon } from "@phosphor-icons/react";
import {
  btnClass,
  DataGrid,
  type GridColumn,
  SectionMessage,
  Switch,
} from "@/client/components/optic";
import {
  GhostRows,
  LoadError,
  Row,
} from "@/client/features/settings/optic/layout";
import { billingAccountQueryOptions } from "@/client/features/billing/billingAccountQuery";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { queryClient } from "@/client/tanstack-db";
import {
  listBillingInvoices,
  setInvoiceEmails,
} from "@/serverFunctions/billing";

const dateFormat: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};

function formatDate(epochMs: number, locale: string) {
  return new Date(epochMs).toLocaleDateString(
    locale === "de" ? "de-DE" : undefined,
    dateFormat,
  );
}

function formatAmount(total: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === "de" ? "de-DE" : undefined, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(total);
}

const invoicesQueryOptions = queryOptions({
  queryKey: ["billing", "invoices"],
  queryFn: () => listBillingInvoices(),
});

type Invoice = Awaited<
  ReturnType<typeof listBillingInvoices>
>["invoices"][number];

function buildColumns(
  t: (key: string) => string,
  locale: string,
): GridColumn<Invoice>[] {
  return [
    {
      id: "number",
      header: t("billing.details.invoice"),
      width: "minmax(130px, 1fr)",
      cell: (invoice) => (
        <span className="o-ws-strong">{invoice.number ?? "—"}</span>
      ),
    },
    {
      id: "date",
      header: t("common.date"),
      width: "120px",
      cell: (invoice) => (
        <span className="o-ws-muted">
          {formatDate(invoice.createdAt, locale)}
        </span>
      ),
    },
    {
      id: "period",
      header: t("billing.details.billing_period"),
      width: "minmax(200px, 1.2fr)",
      hideBelow: 700,
      cell: (invoice) => (
        <span className="o-ws-muted">
          {invoice.periodStart !== null && invoice.periodEnd !== null
            ? `${formatDate(invoice.periodStart, locale)} – ${formatDate(invoice.periodEnd, locale)}`
            : "—"}
        </span>
      ),
    },
    {
      id: "amount",
      header: t("billing.details.amount"),
      width: "110px",
      align: "end",
      cell: (invoice) => formatAmount(invoice.total, invoice.currency, locale),
    },
    {
      id: "status",
      header: t("common.status"),
      width: "100px",
      cell: (invoice) => (
        <span
          className="o-ws-status o-ws-cap"
          data-tone={
            invoice.status === "paid"
              ? "ok"
              : invoice.status === "open"
                ? "warn"
                : undefined
          }
        >
          {invoice.status}
        </span>
      ),
    },
  ];
}

/** Invoice emails and the newest invoices, the billing Invoices tab.
 *  Owner-only at the call site, as the server enforces: invoices show the
 *  billing address. */
export function BillingInvoices({
  invoiceEmailsEnabled,
}: {
  invoiceEmailsEnabled: boolean;
}) {
  return (
    <>
      <InvoiceEmailsToggle invoiceEmailsEnabled={invoiceEmailsEnabled} />
      <InvoiceTable />
    </>
  );
}

function InvoiceEmailsToggle({
  invoiceEmailsEnabled,
}: {
  invoiceEmailsEnabled: boolean;
}) {
  const { t } = useLocale();
  const switchId = useId();
  const mutation = useMutation({
    mutationFn: (enabled: boolean) => setInvoiceEmails({ data: { enabled } }),
    // The error shows inline under the switch.
    meta: { errorToast: false },
    onSuccess: (_, enabled) => {
      queryClient.setQueryData(billingAccountQueryOptions().queryKey, (prev) =>
        prev ? { ...prev, invoiceEmailsEnabled: enabled } : prev,
      );
    },
  });

  const checked = mutation.isPending
    ? mutation.variables
    : invoiceEmailsEnabled;

  return (
    <div className="o-ws-invoice-emails">
      <Row
        label={t("billing.details.email_me_a_receipt_for_each_invoice")}
        htmlFor={switchId}
        description={t("billing.details.stripe_sends_the_receipt_on_your")}
        error={
          mutation.isError
            ? getStandardErrorMessage(
                mutation.error,
                t("billing.details.couldn_t_save_setting"),
              )
            : undefined
        }
      >
        <Switch
          id={switchId}
          checked={checked}
          disabled={mutation.isPending}
          onCheckedChange={(enabled) => mutation.mutate(enabled)}
        />
      </Row>
    </div>
  );
}

function InvoiceTable() {
  const { t, locale } = useLocale();
  const invoicesQuery = useQuery(invoicesQueryOptions);
  const columns = useMemo(() => buildColumns(t, locale), [t, locale]);

  if (invoicesQuery.isPending) {
    return <GhostRows rows={3} label={t("billing.details.loading_invoices")} />;
  }

  if (invoicesQuery.isError) {
    return (
      <LoadError
        error={invoicesQuery.error}
        fallback={t("billing.details.we_couldn_t_load_try_again")}
        onRetry={() => void invoicesQuery.refetch()}
        retrying={invoicesQuery.isFetching}
      />
    );
  }

  const { invoices, hasMore } = invoicesQuery.data;

  if (invoices.length === 0) {
    return (
      <SectionMessage
        compact
        icon={ReceiptIcon}
        title={t("billing.details.no_invoices_yet")}
      >
        {t("billing.details.no_invoices_yet_desc")}
      </SectionMessage>
    );
  }

  return (
    <>
      <DataGrid
        label={t("billing.details.invoices")}
        columns={columns}
        rows={invoices}
        getRowId={(invoice) => invoice.id}
        actionsWidth="84px"
        actionsVisible
        rowActions={(invoice) =>
          invoice.pdfUrl ? (
            <a
              href={invoice.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className={btnClass("quiet", "sm")}
              aria-label={t("billing.details.download_value_pdf", {
                v1:
                  invoice.number ?? t("billing.details.invoice").toLowerCase(),
              })}
            >
              <DownloadSimpleIcon aria-hidden />
              PDF
            </a>
          ) : null
        }
      />
      {hasMore ? (
        <p className="o-ws-table-foot">
          {t(
            "billing.details.showing_your_newest_invoices_manage_subscription",
          )}
        </p>
      ) : null}
    </>
  );
}
