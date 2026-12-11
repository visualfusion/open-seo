import { useQuery } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { Btn, GlassDialog, Seg } from "@/client/components/optic";
import { organizationContextQueryOptions } from "@/client/features/team/organizationQueries";
import { CommandBlock } from "@/client/features/help/SecretHelpPage";
import { Step } from "@/client/features/every-app/Step";
import { Note, Row, Section } from "@/client/features/settings/optic/layout";
import { useLocale } from "@/client/lib/i18n";
import { hasOrgPermission } from "@/lib/org-permissions";
import {
  MovePhase,
  runMove,
  type MoveState,
} from "@/client/features/every-app/runEveryAppMove";
import { parseTransferCode } from "@/shared/every-app-transfer";

enum GatewayPath {
  SetUp = "set-up",
  Existing = "existing",
}

/** Settings → Move to Every App, on self-hosted installs, for owners. */
export function MoveToEveryAppSettings() {
  const { t } = useLocale();
  const { data: organization, isPending } = useQuery(
    organizationContextQueryOptions(),
  );
  const [open, setOpen] = useState(false);
  // Self-hosted installs nearly always run as the owner, so the section holds
  // its place while the role loads instead of pushing the page down after.
  if (
    !isPending &&
    (!organization ||
      !hasOrgPermission(organization.role, { organization: ["delete"] }))
  ) {
    return null;
  }
  return (
    <Section title={t("ui.details.every_app_label")}>
      <Row
        label={t("ui.details.move_to_every_app")}
        description={
          <>
            {t("ui.details.move_to_every_app_desc")}{" "}
            <a
              className="o-ws-link"
              href="https://everyapp.com/docs/apps/openseo"
              target="_blank"
              rel="noreferrer"
            >
              {t("ui.details.about_every_app")}
              <ArrowUpRightIcon aria-hidden />
            </a>
          </>
        }
      >
        <Btn size="sm" disabled={isPending} onClick={() => setOpen(true)}>
          {t("ui.details.move_to_every_app")}
        </Btn>
      </Row>
      {open ? <MoveDialog onClose={() => setOpen(false)} /> : null}
    </Section>
  );
}

function MoveDialog({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  const [path, setPath] = useState(GatewayPath.SetUp);
  const [state, setState] = useState<MoveState>({ status: "idle" });
  const stopped = useRef(false);
  const moving = state.status === "moving";

  const close = () => {
    stopped.current = true;
    onClose();
  };

  return (
    <GlassDialog
      title={t("ui.details.move_to_every_app")}
      description={t("ui.details.move_dialog_desc")}
      // A click outside or Escape mustn't stop a move halfway.
      busy={moving}
      onClose={close}
      size="lg"
    >
      {state.status === "moving" ? (
        <MoveProgress state={state} />
      ) : state.status === "done" ? (
        <MoveDone origin={state.origin} />
      ) : (
        <>
          <div className="o-ws-fields">
            <p>{t("ui.details.already_have_gateway")}</p>
            <Seg
              label={t("ui.details.gateway")}
              block
              value={path}
              onChange={setPath}
              options={[
                {
                  value: GatewayPath.SetUp,
                  label: t("ui.details.set_up_my_gateway"),
                },
                {
                  value: GatewayPath.Existing,
                  label: t("ui.details.i_have_a_gateway"),
                },
              ]}
            />
          </div>
          {path === GatewayPath.SetUp ? (
            <GatewaySetupSteps onReady={() => setPath(GatewayPath.Existing)} />
          ) : (
            <MoveSteps
              failure={state.status === "failed" ? state.message : null}
              onMove={(code) => {
                stopped.current = false;
                void runMove(code, setState, stopped);
              }}
            />
          )}
        </>
      )}
      <div className="o-dialog-actions">
        <Btn
          variant={state.status === "done" ? "primary" : "quiet"}
          onClick={close}
        >
          {state.status === "done"
            ? t("ui.details.done")
            : moving
              ? t("ui.details.stop")
              : t("common.cancel")}
        </Btn>
      </div>
    </GlassDialog>
  );
}

function GatewaySetupSteps({ onReady }: { onReady: () => void }) {
  const { t } = useLocale();
  return (
    <ol className="o-ws-steps">
      <Step title={t("ui.details.get_every_app")}>
        <CommandBlock command="npm install -g everyapp@latest" />
      </Step>
      <Step title={t("ui.details.create_your_gateway")}>
        <CommandBlock command="everyapp setup" />
        <p>
          {t("ui.details.needs")}{" "}
          <a
            className="o-ws-link"
            href="https://dash.cloudflare.com/"
            target="_blank"
            rel="noreferrer"
          >
            {t("ui.details.cloudflare_workers_paid")}
          </a>{" "}
          {t("ui.details.and_domain_on_cloudflare_dns")}
        </p>
      </Step>
      <Step title={t("ui.details.come_back_here")}>
        <Btn size="sm" className="o-ws-fit" onClick={onReady}>
          {t("ui.details.my_gateway_is_ready")}
        </Btn>
      </Step>
    </ol>
  );
}

function MoveSteps({
  failure,
  onMove,
}: {
  failure: string | null;
  onMove: (code: string) => void;
}) {
  const { t } = useLocale();
  const inputId = useId();
  const [code, setCode] = useState("");
  const codeIsValid = parseTransferCode(code) !== null;

  return (
    <ol className="o-ws-steps">
      <Step title={t("ui.details.install_openseo_on_gateway")}>
        <CommandBlock command="everyapp install https://github.com/every-app/open-seo" />
      </Step>
      <Step title={t("ui.details.make_a_transfer_code")}>
        <p>{t("ui.details.make_transfer_code_desc")}</p>
      </Step>
      <Step
        title={
          <label htmlFor={inputId}>{t("ui.details.paste_the_code_here")}</label>
        }
      >
        <form
          className="o-ws-inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (codeIsValid) onMove(code);
          }}
        >
          <input
            id={inputId}
            className="o-input"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="https://openseo.yourdomain.com#…"
            autoComplete="off"
            spellCheck={false}
            data-ph-mask
          />
          <Btn type="submit" variant="primary" disabled={!codeIsValid}>
            {t("ui.details.move_my_data")}
          </Btn>
        </form>
        {failure ? <Note tone="bad">{failure}</Note> : null}
      </Step>
    </ol>
  );
}

const PHASE_LABEL_KEYS: Record<MovePhase, string> = {
  [MovePhase.Data]: "ui.details.move_phase_data",
  [MovePhase.Chats]: "ui.details.move_phase_chats",
  [MovePhase.Files]: "ui.details.move_phase_files",
};

function MoveProgress({
  state,
}: {
  state: Extract<MoveState, { status: "moving" }>;
}) {
  const { t } = useLocale();
  const phaseLabel = t(PHASE_LABEL_KEYS[state.phase]);
  const files = state.phase === MovePhase.Files;
  const share = files
    ? null
    : Math.min(state.done / Math.max(state.total, 1), 1) * 100;
  return (
    <div className="o-ws-progress-block">
      <div className="o-ws-progress-head">
        <span>{phaseLabel}</span>
        {files ? (
          <span className="o-ws-faint o-tnum">
            {t("ui.details.count_files", { v1: state.done.toLocaleString() })}
          </span>
        ) : null}
      </div>
      <div
        className="o-ws-meter"
        role="progressbar"
        aria-label={phaseLabel}
        aria-valuemin={0}
        aria-valuemax={files ? undefined : 100}
        aria-valuenow={share ?? undefined}
        data-indeterminate={files ? "" : undefined}
      >
        <i style={share == null ? undefined : { width: `${share}%` }} />
      </div>
      <p className="o-ws-faint">{t("ui.details.keep_page_open")}</p>
    </div>
  );
}

function MoveDone({ origin }: { origin: string }) {
  const { t } = useLocale();
  return (
    <div className="o-ws-fields">
      <Note tone="ok">{t("ui.details.data_is_on_every_app")}</Note>
      <ul className="o-ws-bullets">
        <li>{t("ui.details.reconnect_google_there")}</li>
        <li>{t("ui.details.turn_off_old_checks")}</li>
      </ul>
      <a className="o-ws-link" href={origin} target="_blank" rel="noreferrer">
        {t("ui.details.open_openseo_on_gateway")}
        <ArrowUpRightIcon aria-hidden />
      </a>
    </div>
  );
}
