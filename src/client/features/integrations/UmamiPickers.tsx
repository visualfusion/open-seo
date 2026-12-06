import { TrashIcon } from "@phosphor-icons/react";
import { Btn } from "@/client/components/optic";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import { Skeleton } from "@/client/components/ui/skeleton";
import { useLocale } from "@/client/lib/i18n";

export type Website = { id: string; name: string; domain?: string | null };

export function loginLabel(instance: {
  baseUrl: string;
  username: string | null;
}): string {
  const host = instance.baseUrl.replace(/^https?:\/\//, "");
  return instance.username ? `${instance.username} @ ${host}` : host;
}

function websiteLabel(website: Website): string {
  return website.domain ? `${website.name} (${website.domain})` : website.name;
}

export function UmamiWebsiteSelect({
  websites,
  value,
  onChange,
}: {
  websites: Website[] | null;
  value: string | null;
  onChange: (websiteId: string | null) => void;
}) {
  const { t } = useLocale();
  if (websites === null) return <Skeleton className="h-9 w-full" />;
  if (websites.length === 0) {
    return (
      <p className="text-sm text-(--o-ink-2)">
        {t("integrations.details.this_umami_login_can_any_websites")}
      </p>
    );
  }
  return (
    <Select
      items={websites.map((website) => ({
        value: website.id,
        label: websiteLabel(website),
      }))}
      value={value}
      onValueChange={onChange}
    >
      <SelectTrigger
        aria-label={t("integrations.details.umami_website")}
        className="w-full"
      >
        <SelectValue placeholder={t("integrations.details.choose_a_website")} />
      </SelectTrigger>
      <SelectContent>
        {websites.map((website) => (
          <SelectItem key={website.id} value={website.id}>
            {websiteLabel(website)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type LoginRow = { id: string; baseUrl: string; username: string | null };

export function SavedUmamiLogins({
  instances,
  onChoose,
  onRemove,
}: {
  instances: LoginRow[];
  onChoose: (instanceId: string) => void;
  onRemove: (instance: LoginRow) => void;
}) {
  const { t } = useLocale();
  return (
    <ul className="divide-y divide-(--o-line) rounded-md border border-(--o-line)">
      {instances.map((instance) => (
        <li
          key={instance.id}
          className="flex items-center justify-between gap-2 px-3 py-2"
        >
          <span className="min-w-0 break-all font-mono text-sm">
            {loginLabel(instance)}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            <Btn
              variant="secondary"
              size="sm"
              onClick={() => onChoose(instance.id)}
            >
              {t("integrations.details.choose_website")}
            </Btn>
            <Btn
              variant="quiet"
              size="sm"
              className="px-1.5"
              icon={<TrashIcon aria-hidden />}
              aria-label={t("integrations.details.remove_umami_login_value", {
                v1: loginLabel(instance),
              })}
              onClick={() => onRemove(instance)}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}
