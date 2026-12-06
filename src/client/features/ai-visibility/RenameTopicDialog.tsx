import { useId, useState } from "react";
import { Btn, GlassDialog } from "@/client/components/optic";
import { Field, FieldLabel } from "@/client/components/ui/field";
import { Input } from "@/client/components/ui/input";
import { useLocale } from "@/client/lib/i18n";

/** Renames a topic. A saved topic's name moves its prompts into that topic. */
export function RenameTopicDialog({
  topic,
  onClose,
  onRename,
}: {
  topic: string;
  onClose: () => void;
  onRename: (name: string) => void;
}) {
  const { t } = useLocale();
  const inputId = useId();
  const [name, setName] = useState(topic);
  const next = name.trim();
  return (
    <GlassDialog
      title={t("ai_visibility.topic_rename")}
      closeButton
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onRename(next);
        }}
      >
        <Field>
          <FieldLabel htmlFor={inputId}>
            {t("ui.ai_visibility_ext.rename_topic.label")}
          </FieldLabel>
          <Input
            id={inputId}
            autoFocus
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <div className="o-dialog-actions">
          <Btn variant="quiet" onClick={onClose}>
            {t("common.cancel")}
          </Btn>
          <Btn
            type="submit"
            variant="primary"
            disabled={!next || next === topic}
          >
            {t("ai_visibility.details.rename")}
          </Btn>
        </div>
      </form>
    </GlassDialog>
  );
}
