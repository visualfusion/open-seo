import { useId, useState } from "react";
import { FileTextIcon, SwordIcon } from "@phosphor-icons/react";
import { Seg, Favicon } from "@/client/components/optic";
import {
  useContextUpdate,
  type ContextCompetitor,
  type ContextKeyPage,
} from "@/client/features/projects/project-context/shared";
import {
  KEY_PAGE_ROLES,
  type KeyPageRole,
  type ProjectContextUpdate,
} from "@/types/schemas/projectContext";
import { Field, TextInput } from "../fields";
import { useLocale } from "@/client/lib/i18n";
import { EntryPanel, FormActions } from "./EntryPanel";
import { provenance } from "./provenance";

// ─────────────────────────────── Competitors

type CompetitorDraft = { domain: string; name: string; notes: string };

export function CompetitorsPanel({
  projectId,
  competitors,
}: {
  projectId: string;
  competitors: ContextCompetitor[];
}) {
  const { locale, t } = useLocale();
  const update = useContextUpdate(projectId);

  const save = (
    previousDomain: string | null,
    draft: CompetitorDraft,
    close: () => void,
  ) => {
    const ops: ProjectContextUpdate[] = [];
    if (previousDomain && previousDomain !== draft.domain.trim()) {
      ops.push({ removeCompetitors: [previousDomain] });
    }
    // Blank values clear stored fields. Omission would preserve agent writes.
    ops.push({
      addCompetitors: [
        {
          domain: draft.domain.trim(),
          name: draft.name.trim(),
          notes: draft.notes.trim(),
        },
      ],
    });
    update.mutate(ops, { onSuccess: close });
  };

  return (
    <EntryPanel
      anchor="cx-competitors"
      title={t("context.competitors.title")}
      addLabel={t("context.competitors.add_button")}
      emptyIcon={SwordIcon}
      emptyTitle={t("context.competitors.empty_title")}
      emptyText={t("reports.ctx.competitors_empty_text")}
      items={competitors}
      getId={(item) => item.id}
      getLabel={(item) => item.domain}
      pending={update.isPending}
      onRemove={(item) => update.mutate([{ removeCompetitors: [item.domain] }])}
      renderItem={(item) => (
        <div className="o-cx-entry">
          <Favicon domain={item.domain} />
          <div className="o-cx-entry-main">
            <p className="o-cx-entry-title">
              <b>{item.domain}</b>
              {item.name ? <span>{item.name}</span> : null}
            </p>
            {item.notes ? <p className="o-cx-text">{item.notes}</p> : null}
            <p className="o-cx-by">
              {provenance(item.updatedBy, item.updatedAt, locale)}
            </p>
          </div>
        </div>
      )}
      renderForm={(item, close) => (
        <CompetitorForm
          initial={item}
          pending={update.isPending}
          onCancel={close}
          onSave={(draft) => save(item?.domain ?? null, draft, close)}
        />
      )}
    />
  );
}

function CompetitorForm({
  initial,
  pending,
  onCancel,
  onSave,
}: {
  initial?: ContextCompetitor;
  pending: boolean;
  onCancel: () => void;
  onSave: (draft: CompetitorDraft) => void;
}) {
  const { t } = useLocale();
  const id = useId();
  const [draft, setDraft] = useState<CompetitorDraft>({
    domain: initial?.domain ?? "",
    name: initial?.name ?? "",
    notes: initial?.notes ?? "",
  });

  return (
    <form
      className="o-cx-form"
      aria-label={
        initial
          ? t("context.editable_list.edit_aria", { label: initial.domain })
          : t("reports.ctx.add_a_competitor")
      }
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.domain.trim() || pending) return;
        onSave(draft);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
    >
      <div className="o-cx-form-grid">
        <Field id={`${id}-domain`} label={t("reports.ctx.domain")}>
          <TextInput
            id={`${id}-domain`}
            autoFocus
            value={draft.domain}
            onChange={(event) =>
              setDraft({ ...draft, domain: event.target.value })
            }
            placeholder={t("context.competitors.domain_placeholder")}
            maxLength={255}
          />
        </Field>
        <Field
          id={`${id}-name`}
          label={t("context.website_setup.col_name")}
          meta={t("reports.ctx.optional")}
        >
          <TextInput
            id={`${id}-name`}
            value={draft.name}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
            placeholder={t("reports.ctx.competitor_name_placeholder")}
            maxLength={120}
          />
        </Field>
      </div>
      <Field
        id={`${id}-notes`}
        label={t("reports.ctx.why_they_matter")}
        meta={t("reports.ctx.optional")}
      >
        <TextInput
          id={`${id}-notes`}
          value={draft.notes}
          onChange={(event) =>
            setDraft({ ...draft, notes: event.target.value })
          }
          placeholder={t("reports.ctx.competitor_notes_placeholder")}
          maxLength={500}
        />
      </Field>
      <FormActions
        pending={pending}
        disabled={!draft.domain.trim()}
        onCancel={onCancel}
      />
    </form>
  );
}

// ─────────────────────────────── Key pages

const ROLE_LABEL_KEYS: Record<KeyPageRole, string> = {
  money: "context.key_pages.role_money",
  hub: "context.key_pages.role_hub",
  spoke: "context.key_pages.role_spoke",
  other: "context.key_pages.role_other",
};

type KeyPageDraft = {
  url: string;
  role: KeyPageRole;
  topic: string;
  notes: string;
};

export function KeyPagesPanel({
  projectId,
  keyPages,
}: {
  projectId: string;
  keyPages: ContextKeyPage[];
}) {
  const { locale, t } = useLocale();
  const update = useContextUpdate(projectId);

  const save = (
    previousUrl: string | null,
    draft: KeyPageDraft,
    close: () => void,
  ) => {
    const ops: ProjectContextUpdate[] = [];
    if (previousUrl && previousUrl !== draft.url.trim()) {
      ops.push({ removeKeyPages: [previousUrl] });
    }
    // Blank values clear stored fields. Omission would preserve agent writes.
    ops.push({
      addKeyPages: [
        {
          url: draft.url.trim(),
          role: draft.role,
          topic: draft.topic.trim(),
          notes: draft.notes.trim(),
        },
      ],
    });
    update.mutate(ops, { onSuccess: close });
  };

  return (
    <EntryPanel
      anchor="cx-key-pages"
      title={t("context.key_pages.title")}
      addLabel={t("context.key_pages.add_button")}
      emptyIcon={FileTextIcon}
      emptyTitle={t("context.key_pages.empty_title")}
      emptyText={t("context.key_pages.empty_desc")}
      items={keyPages}
      getId={(item) => item.id}
      getLabel={(item) => item.url}
      pending={update.isPending}
      onRemove={(item) => update.mutate([{ removeKeyPages: [item.url] }])}
      renderItem={(item) => (
        <div className="o-cx-entry">
          <div className="o-cx-entry-main">
            <p className="o-cx-entry-title">
              <b className="o-cx-url" title={item.url}>
                {item.url.replace(/^https?:\/\//, "")}
              </b>
              <span className="o-cx-role" data-role={item.role}>
                {t(ROLE_LABEL_KEYS[item.role])}
              </span>
            </p>
            {item.topic ? (
              <p className="o-cx-text">
                <span className="o-cx-k">{t("reports.ctx.target_label")}</span>{" "}
                {item.topic}
              </p>
            ) : null}
            {item.notes ? <p className="o-cx-text">{item.notes}</p> : null}
            <p className="o-cx-by">
              {provenance(item.updatedBy, item.updatedAt, locale)}
            </p>
          </div>
        </div>
      )}
      renderForm={(item, close) => (
        <KeyPageForm
          initial={item}
          pending={update.isPending}
          onCancel={close}
          onSave={(draft) => save(item?.url ?? null, draft, close)}
        />
      )}
    />
  );
}

function KeyPageForm({
  initial,
  pending,
  onCancel,
  onSave,
}: {
  initial?: ContextKeyPage;
  pending: boolean;
  onCancel: () => void;
  onSave: (draft: KeyPageDraft) => void;
}) {
  const { t } = useLocale();
  const id = useId();
  const [draft, setDraft] = useState<KeyPageDraft>({
    url: initial?.url ?? "",
    role: initial?.role ?? "other",
    topic: initial?.topic ?? "",
    notes: initial?.notes ?? "",
  });

  return (
    <form
      className="o-cx-form"
      aria-label={
        initial
          ? t("context.editable_list.edit_aria", { label: initial.url })
          : t("reports.ctx.add_a_key_page")
      }
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.url.trim() || pending) return;
        onSave(draft);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
    >
      <Field id={`${id}-url`} label={t("reports.ctx.page_label")}>
        <TextInput
          id={`${id}-url`}
          autoFocus
          value={draft.url}
          onChange={(event) => setDraft({ ...draft, url: event.target.value })}
          placeholder={t("context.key_pages.url_placeholder")}
          maxLength={2048}
        />
      </Field>
      <div className="o-fld">
        <div className="o-fld-head">
          <span className="o-cx-label" aria-hidden>
            {t("reports.ctx.role_label")}
          </span>
        </div>
        <div className="o-cx-seg">
          <Seg
            label={t("context.key_pages.role_aria")}
            size="sm"
            value={draft.role}
            onChange={(role) => setDraft({ ...draft, role })}
            options={KEY_PAGE_ROLES.map((role) => ({
              value: role,
              label: t(ROLE_LABEL_KEYS[role]),
            }))}
          />
        </div>
      </div>
      <div className="o-cx-form-grid">
        <Field
          id={`${id}-topic`}
          label={t("context.key_pages.topic_aria")}
          meta={t("reports.ctx.optional")}
        >
          <TextInput
            id={`${id}-topic`}
            value={draft.topic}
            onChange={(event) =>
              setDraft({ ...draft, topic: event.target.value })
            }
            placeholder={t("reports.ctx.topic_placeholder")}
            maxLength={200}
          />
        </Field>
        <Field
          id={`${id}-notes`}
          label={t("reports.ctx.notes_label")}
          meta={t("reports.ctx.optional")}
        >
          <TextInput
            id={`${id}-notes`}
            value={draft.notes}
            onChange={(event) =>
              setDraft({ ...draft, notes: event.target.value })
            }
            maxLength={500}
          />
        </Field>
      </div>
      <FormActions
        pending={pending}
        disabled={!draft.url.trim()}
        onCancel={onCancel}
      />
    </form>
  );
}
