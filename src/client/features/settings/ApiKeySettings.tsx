import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRightIcon,
  KeyIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { revalidateLogic } from "@tanstack/react-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  Btn,
  ConfirmAction,
  CopyButton,
  DataGrid,
  GlassDialog,
  type GridColumn,
  SectionMessage,
} from "@/client/components/optic";
import { useAppForm } from "@/client/components/form/useAppForm";
import { useOrganizations } from "@/client/features/settings/useOrganizations";
import { captureClientEvent } from "@/client/lib/posthog";
import { getCurrentLocale, useLocale } from "@/client/lib/i18n";
import { authClient } from "@/lib/auth-client";
import { GhostMessage, LoadError, Section } from "./optic/layout";

// Better Auth rejects longer names with INVALID_NAME_LENGTH.
const MAX_KEY_NAME_LENGTH = 32;

// Stamped server-side when the key is created (see the /api-key/create hook
// in lib/auth.ts). Older keys were backfilled; only keys whose user had no
// organization at the time have none.
const apiKeyMetadataSchema = z.looseObject({
  organizationId: z.string().optional(),
});

export function ApiKeySettings() {
  const { t } = useLocale();
  const createKeySchema = z.object({
    name: z.string().trim().min(1, t("settings.details.name_required")),
  });
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<{ id: string; name: string } | null>(
    null,
  );
  const {
    hasMultiple: showOrganization,
    activeOrganizationName,
    organizationName,
  } = useOrganizations();

  const mcpUrl =
    typeof window === "undefined"
      ? "https://app.openseo.so/mcp"
      : `${window.location.origin}/mcp`;

  const apiKeysQuery = useQuery({
    queryKey: ["apiKeys"],
    queryFn: async () => {
      const result = await authClient.apiKey.list();
      if (result.error) {
        throw new Error(
          result.error.message ?? t("settings.details.load_failed_err"),
        );
      }
      return result.data.apiKeys.map((key) => ({
        id: key.id,
        name: key.name,
        start: key.start,
        createdAt: new Date(key.createdAt),
        lastRequest: key.lastRequest ? new Date(key.lastRequest) : null,
        organizationId:
          apiKeyMetadataSchema.safeParse(key.metadata).data?.organizationId ??
          null,
      }));
    },
  });

  const createMutation = useMutation({
    mutationFn: async (keyName: string) => {
      const result = await authClient.apiKey.create({ name: keyName });
      if (result.error || !result.data?.key) {
        throw new Error(
          result.error?.message ?? t("settings.details.create_failed_err"),
        );
      }
      return result.data.key;
    },
    onSuccess: (key) => {
      setCreatedKey(key);
      captureClientEvent("mcp:api_key_created");
      void queryClient.invalidateQueries({ queryKey: ["apiKeys"] });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (keyId: string) => {
      const result = await authClient.apiKey.delete({ keyId });
      if (result.error) {
        throw new Error(
          result.error.message ?? t("settings.details.revoke_failed_err"),
        );
      }
    },
    onSuccess: () => {
      captureClientEvent("mcp:api_key_revoked");
      toast.success(t("settings.api_keys.revoke_dialog.success"));
      setRevoking(null);
      void queryClient.invalidateQueries({ queryKey: ["apiKeys"] });
    },
  });

  const form = useAppForm({
    defaultValues: { name: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: createKeySchema },
    onSubmit: async ({ value }) => {
      await createMutation.mutateAsync(value.name.trim());
    },
  });

  const closeCreateModal = () => {
    setIsCreateOpen(false);
    setCreatedKey(null);
    form.reset();
  };

  type ApiKey = NonNullable<typeof apiKeysQuery.data>[number];
  const dateLocale = getCurrentLocale();
  const columns: GridColumn<ApiKey>[] = [
    {
      id: "name",
      header: t("settings.api_keys.table.name"),
      width: "minmax(160px, 1fr)",
      cell: (key) => (
        <span className="o-ws-strong">
          {key.name || t("settings.api_keys.table.unnamed")}
        </span>
      ),
    },
    {
      id: "key",
      header: t("settings.api_keys.table.key"),
      width: "120px",
      cell: (key) => (
        <span className="o-ws-mono o-ws-muted" data-ph-mask>
          {key.start || "oseo_"}…
        </span>
      ),
    },
    ...(showOrganization
      ? [
          {
            id: "organization",
            header: t("settings.api_keys.table.organization"),
            width: "minmax(120px, 0.8fr)",
            hideBelow: 640,
            cell: (key: ApiKey) => (
              <span className="o-ws-muted">
                {organizationName(key.organizationId) ?? "—"}
              </span>
            ),
          },
        ]
      : []),
    {
      id: "created",
      header: t("settings.api_keys.table.created"),
      width: "110px",
      hideBelow: 560,
      cell: (key) => (
        <span className="o-ws-muted">
          {key.createdAt.toLocaleDateString(dateLocale)}
        </span>
      ),
    },
    {
      id: "lastUsed",
      header: t("settings.api_keys.table.last_used"),
      width: "110px",
      cell: (key) => (
        <span className="o-ws-muted">
          {key.lastRequest
            ? key.lastRequest.toLocaleDateString(dateLocale)
            : t("settings.api_keys.table.never")}
        </span>
      ),
    },
  ];

  return (
    <Section
      title={t("settings.api_keys.title")}
      count={apiKeysQuery.data?.length || undefined}
      description={
        <>
          {t("settings.details.desc_prefix")}{" "}
          <a
            className="o-ws-link"
            href="https://openseo.so/docs/mcp"
            target="_blank"
            rel="noreferrer"
          >
            {t("settings.api_keys.setup_guide")}
            <ArrowUpRightIcon aria-hidden />
          </a>
        </>
      }
      actions={
        <Btn
          size="sm"
          icon={<PlusIcon aria-hidden />}
          onClick={() => setIsCreateOpen(true)}
        >
          {t("settings.api_keys.create_button")}
        </Btn>
      }
      flush
    >
      {apiKeysQuery.isPending ? (
        <GhostMessage lines={1} label={t("settings.details.loading_keys")} />
      ) : apiKeysQuery.data === undefined ? (
        <LoadError
          error={apiKeysQuery.error}
          fallback={t("settings.api_keys.error_loading")}
          onRetry={() => void apiKeysQuery.refetch()}
          retrying={apiKeysQuery.isFetching}
        />
      ) : apiKeysQuery.data.length === 0 ? (
        <SectionMessage
          compact
          icon={KeyIcon}
          title={t("settings.details.empty_title")}
        />
      ) : (
        <DataGrid
          label={t("settings.api_keys.title")}
          columns={columns}
          rows={apiKeysQuery.data}
          getRowId={(key) => key.id}
          actionsWidth="48px"
          rowActions={(key) => (
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm o-icon-btn o-ws-quiet-danger"
              aria-label={t("settings.details.revoke_aria", {
                name: key.name || t("settings.details.api_key_fallback"),
              })}
              title={t("settings.api_keys.table.revoke")}
              onClick={() =>
                setRevoking({
                  id: key.id,
                  name: key.name || t("settings.api_keys.table.unnamed"),
                })
              }
            >
              <TrashIcon aria-hidden />
            </button>
          )}
        />
      )}

      {revoking ? (
        <ConfirmAction
          title={t("settings.details.revoke_confirm_title", {
            name: revoking.name,
          })}
          confirmLabel={t("settings.details.revoke_confirm_button")}
          pending={revokeMutation.isPending}
          onClose={() => setRevoking(null)}
          onConfirm={() => revokeMutation.mutate(revoking.id)}
        >
          {t("settings.details.revoke_confirm_desc")}
        </ConfirmAction>
      ) : null}

      {isCreateOpen ? (
        createdKey ? (
          <GlassDialog
            title={t("settings.details.copy_key_title")}
            // The key is shown once, so only Done closes the reveal step.
            busy
            onClose={closeCreateModal}
            description={
              <>
                {t("settings.details.copy_key_desc_before")}
                <code>Authorization: Bearer</code>
                {t("settings.details.copy_key_desc_mid")}
                <code className="o-ws-break">{mcpUrl}</code>.
              </>
            }
          >
            <div className="o-ws-cmd">
              <pre data-ph-mask>
                <code>{createdKey}</code>
              </pre>
              <CopyButton
                value={createdKey}
                successMessage={t("settings.details.copy_key_success")}
                label={t("settings.details.copy_key_label")}
                variant="quiet"
                iconOnly
              />
            </div>
            <div className="o-dialog-actions">
              <Btn variant="primary" onClick={closeCreateModal}>
                {t("settings.api_keys.create_dialog.done")}
              </Btn>
            </div>
          </GlassDialog>
        ) : (
          <GlassDialog
            title={t("settings.api_keys.create_dialog.title")}
            description={
              showOrganization
                ? t("settings.details.this_key_works_in_org", {
                    org: activeOrganizationName ?? "",
                  })
                : undefined
            }
            onClose={closeCreateModal}
            busy={createMutation.isPending}
            size="sm"
          >
            <form.AppForm>
              <form.Form>
                <form.AppField name="name">
                  {(field) => (
                    <field.TextField
                      label={t("settings.api_keys.create_dialog.name_label")}
                      placeholder={t("settings.details.name_placeholder_optic")}
                      maxLength={MAX_KEY_NAME_LENGTH}
                      required
                      autoFocus
                    />
                  )}
                </form.AppField>
                <div className="o-dialog-actions">
                  <Btn variant="quiet" onClick={closeCreateModal}>
                    {t("settings.api_keys.create_dialog.cancel")}
                  </Btn>
                  <form.Subscribe selector={(state) => state.isSubmitting}>
                    {(isSubmitting) => (
                      <Btn
                        type="submit"
                        variant="primary"
                        pending={isSubmitting}
                      >
                        {t("settings.details.create_submit")}
                      </Btn>
                    )}
                  </form.Subscribe>
                </div>
              </form.Form>
            </form.AppForm>
          </GlassDialog>
        )
      ) : null}
    </Section>
  );
}
