import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { Link } from "@tanstack/react-router";
import {
  CaretRightIcon,
  CheckCircleIcon,
  XCircleIcon,
  DownloadSimpleIcon,
  ArrowClockwiseIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { z } from "zod";
import { revalidateLogic } from "@tanstack/react-form";
import { useAppForm } from "@/client/components/form/useAppForm";
import { SafeExternalLink } from "@/client/components/SafeExternalLink";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/client/components/ui/collapsible";
import {
  checkIndexNowKeyFiles,
  getIndexNowSetup,
  setUpIndexNow,
  submitIndexNowUrls,
} from "@/serverFunctions/indexnow";
import { Step } from "@/client/features/every-app/Step";
import { getFieldError } from "@/client/lib/forms";
import { Btn, btnClass, CopyButton } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { LoadError, Row, Section } from "./optic/layout";

function splitUrls(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

type KeyFileHost = Awaited<
  ReturnType<typeof checkIndexNowKeyFiles>
>["hosts"][number];

// A host that forwards to another one or doesn't load has no pages to
// submit, so it doesn't need the file.
const isUnused = (host: KeyFileHost) =>
  host.status === "moved" || host.status === "unreachable";

function downloadKeyFile(key: string) {
  const url = URL.createObjectURL(new Blob([key], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${key}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * IndexNow tells Bing and the other participating engines which pages
 * changed. The site proves ownership by hosting the project's key file.
 */
export function IndexNowSettings({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const urlsSchema = z.object({
    urls: z
      .string()
      .refine(
        (value) => splitUrls(value).length > 0,
        t("settings.indexnow.urls_required"),
      ),
  });
  const agentPrompt = t("settings.indexnow.agent_prompt");
  const queryClient = useQueryClient();
  const urlsId = useId();
  const setupQueryKey = ["indexnow-setup", projectId];
  const setupQuery = useQuery({
    queryKey: setupQueryKey,
    queryFn: () => getIndexNowSetup({ data: { projectId } }),
    // Website edits elsewhere don't invalidate this, so refetch on each visit.
    staleTime: 0,
  });

  const setUpMutation = useMutation({
    mutationFn: () => setUpIndexNow({ data: { projectId } }),
    onSuccess: (setup) => queryClient.setQueryData(setupQueryKey, setup),
  });

  const keyFilesQueryKey = ["indexnow-key-files", projectId];
  const hasKey = Boolean(setupQuery.data?.domain && setupQuery.data.key);
  const keyFilesQuery = useQuery({
    queryKey: keyFilesQueryKey,
    queryFn: () => checkIndexNowKeyFiles({ data: { projectId } }),
    enabled: hasKey,
  });

  const submitMutation = useMutation({
    mutationFn: (urls: string[]) =>
      submitIndexNowUrls({ data: { projectId, urls } }),
  });

  const form = useAppForm({
    defaultValues: { urls: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: urlsSchema },
    onSubmit: async ({ value, formApi }) => {
      const result = await submitMutation.mutateAsync(splitUrls(value.urls));
      const failed = result.hosts.filter((host) => host.status === "failed");
      const sent = result.hosts
        .filter((host) => host.status === "submitted")
        .reduce((count, host) => count + host.urlCount, 0);

      for (const host of failed) {
        toast.error(t("settings.indexnow.toasts.failed"), {
          description: host.message,
          duration: 10_000,
        });
      }
      if (sent > 0) {
        toast.success(t("settings.indexnow.toasts.submitted", { count: sent }));
      }
      if (result.skipped.length > 0) {
        toast.warning(
          t("settings.indexnow.toasts.skipped", {
            count: result.skipped.length,
            domain: setupQuery.data?.domain ?? "",
          }),
        );
      }
      if (failed.length > 0) {
        void queryClient.invalidateQueries({ queryKey: keyFilesQueryKey });
      }
      if (failed.length === 0 && sent > 0) formApi.reset();
    },
  });

  const description = t("settings.indexnow.description");

  if (setupQuery.isError) {
    return (
      <Section
        id="indexnow"
        title={t("settings.indexnow.title")}
        description={description}
      >
        <LoadError
          error={setupQuery.error}
          fallback={t("settings.indexnow.error_loading")}
          onRetry={() => void setupQuery.refetch()}
          retrying={setupQuery.isFetching}
        />
      </Section>
    );
  }
  // The section and a ghost of the "Set up IndexNow" row hold its place while
  // it loads, so Crawler access below doesn't jump when it lands. That row is
  // the common case: a project that hasn't set up IndexNow yet.
  if (!setupQuery.data)
    return (
      <Section id="indexnow" title="IndexNow" description={description}>
        <div role="status" aria-label="Loading IndexNow">
          <Row
            label={
              <span className="o-ws-ghost-line">
                <span className="o-ghost" style={{ width: 110 }} />
              </span>
            }
            description={
              <span className="o-ws-ghost-line">
                <span className="o-ghost" style={{ width: 240 }} />
              </span>
            }
          >
            <span
              className="o-ghost"
              style={{ width: 124, height: 28, borderRadius: 6 }}
            />
          </Row>
        </div>
      </Section>
    );
  const { domain, key } = setupQuery.data;

  return (
    <Section
      id="indexnow"
      title={t("settings.indexnow.title")}
      description={description}
    >
      {!domain ? (
        <Row label={t("settings.details.add_website_first")}>
          <Link
            to="/p/$projectId/settings"
            params={{ projectId }}
            className={btnClass("secondary", "sm")}
          >
            {t("settings.details.general_settings")}
          </Link>
        </Row>
      ) : !key ? (
        <Row
          label={t("settings.indexnow.setup_button")}
          description={t("settings.details.creates_key_desc", { domain })}
        >
          <Btn
            size="sm"
            pending={setUpMutation.isPending}
            onClick={() => setUpMutation.mutate()}
          >
            {t("settings.indexnow.setup_button")}
          </Btn>
        </Row>
      ) : (
        <ol className="o-ws-steps o-ws-indexnow">
          <KeyFileStep
            domain={domain}
            indexNowKey={key}
            hosts={keyFilesQuery.data?.hosts}
            isChecking={keyFilesQuery.isFetching}
            onCheck={() => void keyFilesQuery.refetch()}
          />
          <Step title={t("settings.indexnow.step2_title")}>
            <p>{t("settings.indexnow.step2_desc")}</p>
            <form.AppForm>
              <form.Form className="o-ws-indexnow-form">
                <form.Field name="urls">
                  {(field) => {
                    const error = getFieldError(field.state.meta.errors);
                    return (
                      <div className="o-ws-stack">
                        <label htmlFor={urlsId} className="o-ws-faint">
                          {t("settings.details.urls_one_per_line")}
                        </label>
                        <textarea
                          id={urlsId}
                          data-slot="textarea"
                          className="o-ws-mono"
                          name={field.name}
                          rows={4}
                          value={field.state.value}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          onBlur={field.handleBlur}
                          placeholder={`https://${domain}/new-page`}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={
                            error ? `${urlsId}-error` : undefined
                          }
                        />
                        {error ? (
                          <p
                            id={`${urlsId}-error`}
                            className="o-ws-hint o-ws-error"
                            role="alert"
                          >
                            {error}
                          </p>
                        ) : null}
                      </div>
                    );
                  }}
                </form.Field>
                <form.Subscribe selector={(state) => state.isSubmitting}>
                  {(isSubmitting) => (
                    <Btn
                      type="submit"
                      variant="primary"
                      size="sm"
                      className="o-ws-fit"
                      pending={isSubmitting}
                    >
                      {t("settings.indexnow.submit")}
                    </Btn>
                  )}
                </form.Subscribe>
              </form.Form>
            </form.AppForm>
            <div className="o-ws-agent-tip">
              <div>
                <p>
                  {t("settings.indexnow.agent_hint")}{" "}
                  <span className="o-ws-quote">“{agentPrompt}”</span>
                </p>
                <p className="o-ws-faint">
                  {t("settings.indexnow.agent_subhint")}
                </p>
              </div>
              <CopyButton
                value={agentPrompt}
                successMessage={t("settings.indexnow.agent_copy_success")}
                label={t("settings.indexnow.agent_copy_label")}
                variant="quiet"
                iconOnly
              />
            </div>
          </Step>
        </ol>
      )}
    </Section>
  );
}

function KeyFileStep({
  domain,
  indexNowKey,
  hosts,
  isChecking,
  onCheck,
}: {
  domain: string;
  indexNowKey: string;
  hosts: KeyFileHost[] | undefined;
  isChecking: boolean;
  onCheck: () => void;
}) {
  const { t } = useLocale();
  const used = hosts?.filter((host) => !isUnused(host)) ?? [];
  // Until the check answers, list both addresses without a status.
  const shown: { host: string; status?: KeyFileHost["status"] }[] = !hosts
    ? [{ host: domain }, { host: `www.${domain}` }]
    : used.length > 0
      ? used
      : hosts;
  const verified =
    used.length > 0 && used.every((host) => host.status === "found");

  return (
    <Step
      done={verified}
      title={
        verified
          ? t("settings.indexnow.step1_title_verified")
          : t("settings.indexnow.step1_title_pending")
      }
    >
      {verified ? null : (
        <>
          <Btn
            size="sm"
            className="o-ws-fit"
            icon={<DownloadSimpleIcon aria-hidden />}
            onClick={() => downloadKeyFile(indexNowKey)}
          >
            {t("settings.indexnow.download_key_file")}
          </Btn>
          <p>{t("settings.indexnow.key_file_location")}</p>
        </>
      )}
      <ul className="o-ws-keyfiles">
        {shown.map((host) => (
          <li key={host.host}>
            <SafeExternalLink
              url={`https://${host.host}/${indexNowKey}.txt`}
              label={`https://${host.host}/${indexNowKey}.txt`}
              className="o-ws-ext o-ws-mono"
            />
            {host.status ? <KeyFileStatus status={host.status} /> : null}
          </li>
        ))}
      </ul>
      <Btn
        size="sm"
        variant="quiet"
        className="o-ws-fit o-ws-tight"
        icon={<ArrowClockwiseIcon aria-hidden />}
        pending={isChecking}
        onClick={onCheck}
      >
        {t("settings.indexnow.check_again")}
      </Btn>
      {verified ? null : (
        <Collapsible>
          <CollapsibleTrigger className="o-ws-disclose">
            <CaretRightIcon aria-hidden />
            {t("settings.indexnow.how_to_add_title")}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="o-ws-bullets o-ws-disclosed">
              <li>{t("settings.indexnow.how_to_add_code")}</li>
              <li>{t("settings.indexnow.how_to_add_wordpress")}</li>
              <li>{t("settings.indexnow.how_to_add_cloudflare")}</li>
              <li>{t("settings.indexnow.how_to_add_builders")}</li>
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </Step>
  );
}

function KeyFileStatus({ status }: { status: KeyFileHost["status"] }) {
  const { t } = useLocale();
  const problem =
    status === "missing" ||
    status === "wrong_content" ||
    status === "redirects";
  const Icon =
    status === "found" ? CheckCircleIcon : problem ? XCircleIcon : undefined;
  return (
    <span
      className="o-ws-keystatus"
      data-tone={status === "found" ? "ok" : problem ? "bad" : undefined}
    >
      {Icon ? <Icon aria-hidden /> : null}
      {t(`settings.indexnow.status.${status}`)}
    </span>
  );
}
