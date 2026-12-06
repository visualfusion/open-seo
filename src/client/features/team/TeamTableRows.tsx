import {
  CrownIcon,
  FolderLockIcon,
  DotsThreeIcon,
  PaperPlaneRightIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { GridColumn } from "@/client/components/optic";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";
import { hasOrgPermission } from "@/lib/org-permissions";
import { useLocale, type Locale } from "@/client/lib/i18n";

type Translate = (
  key: string,
  params?: Record<string, string | number>,
) => string;

const ROLE_LABEL_KEYS: Record<string, string> = {
  owner: "team.roles.owner",
  admin: "team.roles.admin",
  member: "team.roles.member",
};

function formatRole(role: string, t: Translate) {
  return role
    .split(",")
    .map((name) => {
      const key = ROLE_LABEL_KEYS[name.trim()];
      return key ? t(key) : name.trim();
    })
    .join(", ");
}

// projectIds: the projects a Member was picked for; null opens every project.
export type Member = {
  id: string;
  userId: string;
  role: string;
  projectIds: string[] | null;
  user: { name?: string | null; email: string };
};

export type Invitation = {
  id: string;
  email: string;
  role?: string | null;
  projectIds: string[] | null;
  expiresAt: Date | string;
};

/** One row of the team list: a member, or an invitation still pending. */
export type TeamRow =
  | { kind: "member"; id: string; member: Member; isSelf: boolean }
  | { kind: "invitation"; id: string; invitation: Invitation };

// Past this many, the rest of a member's projects are counted, not named.
const NAMED_PROJECTS = 3;

/** The projects a Member was picked for, under their name. */
function pickedProjects(
  projectIds: string[] | null,
  projectNames: Map<string, string>,
  t: Translate,
) {
  if (!projectIds) return null;
  const names = projectIds.flatMap((id) => {
    const name = projectNames.get(id);
    return name ? [name] : [];
  });
  const hidden = names.length - NAMED_PROJECTS;
  if (names.length === 0) return t("team.table.no_projects");
  const list = names.slice(0, NAMED_PROJECTS).join(", ");
  return hidden > 0
    ? t("team.table.more_projects", { list, count: hidden })
    : list;
}

function Person({
  initial,
  name,
  detail,
  projects,
  pending = false,
}: {
  initial: string;
  name: ReactNode;
  detail?: string;
  projects: string | null;
  pending?: boolean;
}) {
  return (
    <span className="o-ws-person">
      <span className="o-ws-avatar" data-pending={pending ? "" : undefined}>
        {initial.toUpperCase()}
      </span>
      <span className="o-ws-person-text">
        <span className="o-ws-person-name" data-ph-mask>
          {name}
        </span>
        {detail ? (
          <span className="o-ws-person-detail" data-ph-mask>
            {detail}
          </span>
        ) : null}
        {projects ? (
          <span className="o-ws-person-detail">{projects}</span>
        ) : null}
      </span>
    </span>
  );
}

export function teamColumns(
  projectNames: Map<string, string>,
  t: Translate,
  locale: Locale,
): GridColumn<TeamRow>[] {
  return [
    {
      id: "member",
      header: t("team.table.member"),
      width: "minmax(240px, 1fr)",
      cell: (row) => {
        if (row.kind === "invitation") {
          const { invitation } = row;
          return (
            <Person
              pending
              initial={invitation.email.charAt(0)}
              name={invitation.email}
              projects={pickedProjects(invitation.projectIds, projectNames, t)}
            />
          );
        }
        const { member, isSelf } = row;
        return (
          <Person
            initial={(member.user.name || member.user.email).charAt(0)}
            name={
              <>
                {member.user.name || member.user.email}
                {isSelf ? (
                  <span className="o-ws-faint"> {t("team.table.you")}</span>
                ) : null}
              </>
            }
            detail={member.user.name ? member.user.email : undefined}
            projects={pickedProjects(member.projectIds, projectNames, t)}
          />
        );
      },
    },
    {
      id: "role",
      header: t("team.table.role"),
      width: "120px",
      cell: (row) => (
        <span className="o-ws-tag">
          {formatRole(
            row.kind === "member"
              ? row.member.role
              : (row.invitation.role ?? "member"),
            t,
          )}
        </span>
      ),
    },
    {
      id: "status",
      header: t("team.table.status"),
      width: "minmax(150px, 200px)",
      hideBelow: 560,
      cell: (row) =>
        row.kind === "member" ? (
          <span className="o-ws-status" data-tone="ok">
            {t("team.table.active")}
          </span>
        ) : (
          <span className="o-ws-status" data-tone="warn">
            {t("team.table.invited", {
              date: new Date(row.invitation.expiresAt).toLocaleDateString(
                locale,
              ),
            })}
          </span>
        ),
    },
  ];
}

/** The "…" menu at the end of a team row. */
function RowMenu({ label, children }: { label: string; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm o-icon-btn"
            aria-label={label}
          />
        }
      >
        <DotsThreeIcon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MemberMenu({
  member,
  isSelf,
  canManageTeam,
  isOwner,
  isRemoving,
  onRemove,
  onEditAccess,
  onTransferOwnership,
}: {
  member: Member;
  isSelf: boolean;
  canManageTeam: boolean;
  isOwner: boolean;
  isRemoving: boolean;
  /** Opens the removal confirmation. */
  onRemove: () => void;
  onEditAccess: () => void;
  onTransferOwnership: () => void;
}) {
  const { t } = useLocale();
  const memberIsOwner = hasOrgPermission(member.role, {
    billing: ["manage"],
  });
  // Owners are protected server-side (only an owner can touch an owner; the
  // last owner can't be removed) — don't render controls that would just 403.
  const canRemove = canManageTeam && !isSelf && (!memberIsOwner || isOwner);
  // Owners can always remove, so these only ever add to the remove menu.
  const canTransferOwnership = isOwner && !isSelf && !memberIsOwner;
  const canEditAccess = canManageTeam && !isSelf && !memberIsOwner;
  if (!canRemove) return null;

  return (
    <RowMenu
      label={t("team.table.actions_for_member", { email: member.user.email })}
    >
      {canEditAccess ? (
        <DropdownMenuItem onClick={onEditAccess}>
          <FolderLockIcon />
          {t("team.table.edit_access")}
        </DropdownMenuItem>
      ) : null}
      {canTransferOwnership ? (
        <DropdownMenuItem onClick={onTransferOwnership}>
          <CrownIcon />
          {t("team.table.transfer_ownership")}
        </DropdownMenuItem>
      ) : null}
      <DropdownMenuItem
        variant="destructive"
        disabled={isRemoving}
        onClick={onRemove}
      >
        <TrashIcon />
        {t("team.table.remove_member")}
      </DropdownMenuItem>
    </RowMenu>
  );
}

export function InvitationMenu({
  invitation,
  isResending,
  isCanceling,
  onResend,
  onCancel,
}: {
  invitation: Invitation;
  isResending: boolean;
  isCanceling: boolean;
  onResend: () => void;
  /** Opens the cancel confirmation. */
  onCancel: () => void;
}) {
  const { t } = useLocale();
  return (
    <RowMenu
      label={t("team.table.actions_for_invitation", {
        email: invitation.email,
      })}
    >
      <DropdownMenuItem disabled={isResending} onClick={onResend}>
        <PaperPlaneRightIcon />
        {t("team.table.resend")}
      </DropdownMenuItem>
      <DropdownMenuItem
        variant="destructive"
        disabled={isCanceling}
        onClick={onCancel}
      >
        <TrashIcon />
        {t("team.table.cancel_invitation")}
      </DropdownMenuItem>
    </RowMenu>
  );
}
