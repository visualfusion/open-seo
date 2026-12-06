import { useLocale } from "@/client/lib/i18n";
import type { ReactNode } from "react";
import { type Icon as PhosphorIcon } from "@phosphor-icons/react";
import { GoogleGlyph } from "@/client/features/gsc/GoogleGlyph";
import { Btn } from "@/client/components/optic";

export function GoogleProjectEmptyState({
  name,
  pitch,
  start,
  hasGrant,
  disabled,
  canManage,
  onChoose,
  onLink,
  children,
}: {
  name: string;
  /** Sells the connection with the standard empty state, as on the dashboard. */
  pitch?: { icon: PhosphorIcon; title: string };
  /** Under a centred title that already says to connect: just the button. */
  start?: boolean;
  hasGrant: boolean;
  disabled: boolean;
  canManage: boolean;
  onChoose: () => void;
  onLink: () => void;
  children?: ReactNode;
}) {
  const { t } = useLocale();
  const description = hasGrant
    ? t("integrations.details.choose_a_value_property_this_project", {
        v1: name,
      })
    : t("integrations.details.connect_value_to_see_s_data", { v1: name });
  const label = disabled
    ? t("auth.onboarding.gsc.opening_google")
    : canManage
      ? hasGrant
        ? t("integrations.details.choose_property")
        : t("settings.crawler_access.connect")
      : t("integrations.details.manage_google_accounts");
  const canAct = canManage || hasGrant;
  const onClick = hasGrant ? onChoose : onLink;
  const showGlyph = !disabled && !hasGrant;
  const primaryButton = canAct ? (
    <Btn
      variant="primary"
      size={start ? undefined : "sm"}
      onClick={onClick}
      pending={disabled}
      icon={
        showGlyph ? (
          // The white chip keeps the brand colours readable on the
          // primary button.
          <span className="o-ws-glyph-chip">
            <GoogleGlyph />
          </span>
        ) : null
      }
    >
      {label}
    </Btn>
  ) : null;

  if (start)
    return (
      <>
        {hasGrant ? <p className="o-ws-gcard-desc">{description}</p> : null}
        <div className="o-ws-gcard-actions">
          {children}
          {primaryButton}
        </div>
      </>
    );

  if (pitch) {
    const Icon = pitch.icon;
    return (
      <div className="o-msg o-ws-gcard-pitch">
        <span className="o-ic">
          <Icon aria-hidden />
        </span>
        <h3>{pitch.title}</h3>
        <p>{description}</p>
        <div className="o-actions">
          {children}
          {primaryButton}
        </div>
      </div>
    );
  }

  return (
    <>
      <p className="o-ws-gcard-desc">{description}</p>
      <div className="o-ws-gcard-actions">
        {children}
        {canAct ? (
          <Btn
            size="sm"
            onClick={onClick}
            pending={disabled}
            icon={showGlyph ? <GoogleGlyph className="o-ws-glyph" /> : null}
          >
            {label}
          </Btn>
        ) : null}
      </div>
    </>
  );
}
