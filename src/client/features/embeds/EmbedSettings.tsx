import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyButton, Seg, Switch } from "@/client/components/optic";
import { organizationContextQueryOptions } from "@/client/features/team/organizationQueries";
import {
  LoadError,
  Row,
  Section,
} from "@/client/features/settings/optic/layout";
import { usesBetterAuthClient } from "@/lib/auth-mode";
import { hasOrgPermission } from "@/lib/org-permissions";
import { getEmbedLink, setEmbedLink } from "@/serverFunctions/embeds";
import { EmbedWidget, embedPath } from "@/shared/embeds";
import { useLocale } from "@/client/lib/i18n";

const OVERVIEW = "overview";

// The overview has every widget; the others are one widget each.
const VIEW_CONFIGS: {
  value: string;
  labelKey: string;
  widget?: EmbedWidget;
}[] = [
  { value: OVERVIEW, labelKey: "settings.details.embed_overview" },
  {
    value: EmbedWidget.Rankings,
    labelKey: "settings.details.embed_rank_tracking",
    widget: EmbedWidget.Rankings,
  },
  {
    value: EmbedWidget.SearchConsole,
    labelKey: "settings.details.embed_search_console",
    widget: EmbedWidget.SearchConsole,
  },
];

/**
 * The project's embed link: live, read-only views another dashboard can
 * frame. One switch covers the project; the view picker builds each URL.
 * Owners and admins only, like the integrations it publishes.
 */
export function EmbedSettings({ projectId }: { projectId: string }) {
  const org = useQuery(organizationContextQueryOptions());
  if (
    !usesBetterAuthClient() ||
    !org.data ||
    !hasOrgPermission(org.data.role, { integration: ["manage"] })
  )
    return null;
  return <EmbedSettingsCard projectId={projectId} />;
}

function EmbedSettingsCard({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const switchId = useId();
  const [view, setView] = useState(OVERVIEW);
  const queryKey = ["embed-link", projectId];
  const linkQuery = useQuery({
    queryKey,
    queryFn: () => getEmbedLink({ data: { projectId } }),
  });
  const mutation = useMutation({
    mutationFn: (enabled: boolean) =>
      setEmbedLink({ data: { projectId, enabled } }),
    onSuccess: (link) => queryClient.setQueryData(queryKey, link),
  });
  const token = linkQuery.data?.token;
  const widget = VIEW_CONFIGS.find((item) => item.value === view)?.widget;
  const url = token
    ? `${window.location.origin}${embedPath(token, widget)}`
    : null;

  return (
    <Section
      id="embed-links"
      title={t("settings.details.embed_title")}
      description={t("settings.details.embed_desc")}
    >
      {linkQuery.isError ? (
        <LoadError
          error={linkQuery.error}
          fallback={t("settings.details.embed_load_error")}
          onRetry={() => void linkQuery.refetch()}
          retrying={linkQuery.isFetching}
        />
      ) : (
        <>
          <Row
            label={t("settings.details.embed_toggle_label")}
            htmlFor={switchId}
            description={
              token
                ? t("settings.details.embed_toggle_on_desc")
                : t("settings.details.embed_toggle_off_desc")
            }
          >
            <Switch
              id={switchId}
              checked={mutation.isPending ? mutation.variables : Boolean(token)}
              disabled={!linkQuery.data || mutation.isPending}
              onCheckedChange={(checked) => mutation.mutate(checked)}
            />
          </Row>
          {url ? (
            <Row field label={t("settings.details.embed_link_label")}>
              <div className="o-ws-embed">
                <Seg
                  label={t("settings.details.embed_view_label")}
                  block
                  value={view}
                  onChange={setView}
                  options={VIEW_CONFIGS.map(({ value, labelKey }) => ({
                    value,
                    label: t(labelKey),
                  }))}
                />
                <div className="o-ws-copy-field">
                  <input
                    readOnly
                    value={url}
                    aria-label={t("settings.details.embed_input_aria")}
                    className="o-input o-ws-mono"
                    onFocus={(event) => event.currentTarget.select()}
                  />
                  <CopyButton
                    value={url}
                    successMessage={t("settings.details.embed_copied")}
                    label={t("settings.details.embed_copy_label")}
                    variant="quiet"
                    iconOnly
                  />
                </div>
              </div>
            </Row>
          ) : null}
        </>
      )}
    </Section>
  );
}
