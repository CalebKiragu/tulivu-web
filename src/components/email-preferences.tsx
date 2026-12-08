import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiErrorMessage, type NotificationPreferences } from "@/lib/api";
import { useAuth } from "@/lib/queries";
import { Button, Callout, Card, Field, Select, Skeleton } from "./ui";

const fields = [
  { key: "daily", title: "Daily campaign reminders", detail: "Start a campaign or return to one that needs attention." },
  { key: "important", title: "Campaign review alerts", detail: "A campaign workflow has finished and is ready for review." },
  { key: "critical", title: "Campaign failure alerts", detail: "A workflow failed, was interrupted, or could not execute." },
] as const;

const updateField = { key: "updates", title: "Product updates", detail: "Receive announcements from the Tulivu team." } as const;

function ToggleList({ value, busy, change, includeUpdates }: {
  value: NotificationPreferences;
  busy: boolean;
  includeUpdates?: boolean;
  change: (key: keyof NotificationPreferences, checked: boolean) => void;
}) {
  return (
    <div className="divide-y divide-line">
      {(includeUpdates ? [...fields, updateField] : fields).map((field) => (
        <label key={field.key} className="flex cursor-pointer items-center justify-between gap-4 py-3">
          <span>
            <span className="block text-sm font-semibold text-forest">{field.title}</span>
            <span className="text-xs text-muted">{field.detail}</span>
          </span>
          <input type="checkbox" className="h-4 w-4 accent-forest" checked={Boolean(value[field.key])} disabled={busy}
            onChange={(event) => change(field.key, event.target.checked)} />
        </label>
      ))}
    </div>
  );
}

export function EmailPreferences() {
  const client = useQueryClient();
  const userId = useAuth().data?.auth.userId;
  const key = ["email-preferences", userId] as const;
  const query = useQuery({ queryKey: key, queryFn: api.notificationPreferences });
  const update = useMutation({
    mutationFn: api.saveNotificationPreferences,
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  return (
    <Card className="space-y-3 p-5">
      <h2 className="text-lg text-forest">Email preferences</h2>
      {query.isPending ? <Skeleton className="h-24" /> : null}
      {query.isError ? <Button variant="secondary" onClick={() => void query.refetch()}>Retry preferences</Button> : null}
      {query.data && !query.data.emailVerified ? <Callout tone="info">Sign in with Google to verify your email before Tulivu sends notifications.</Callout> : null}
      {query.data ? <ToggleList value={query.data} busy={update.isPending} includeUpdates
        change={(field, checked) => update.mutate({ ...query.data, [field]: checked })} /> : null}
      {update.isError ? <Callout tone="warning">{apiErrorMessage(update.error)}</Callout> : null}
    </Card>
  );
}

export function EmailPolicy() {
  const client = useQueryClient();
  const key = ["platform-email-policy"] as const;
  const query = useQuery({ queryKey: key, queryFn: api.adminNotifications });
  const update = useMutation({
    mutationFn: api.saveAdminNotifications,
    onSuccess: (policy) => client.setQueryData(key, { ...query.data, policy }),
  });
  const policy = query.data?.policy;
  return (
    <Card className="space-y-3 p-5">
      <h2 className="text-lg text-forest">Email controls</h2>
      {query.isPending ? <Skeleton className="h-24" /> : null}
      {query.isError ? <Button variant="secondary" onClick={() => void query.refetch()}>Retry email controls</Button> : null}
      {query.data && !query.data.deliveryConfigured ? <Callout tone="warning">Email delivery needs SES SMTP configuration.</Callout> : null}
      {policy ? (
        <>
          <p className="text-xs text-muted">Enabled messages go to users who opt in to that category.</p>
          <ToggleList value={policy} busy={update.isPending}
            change={(field, checked) => update.mutate({ ...policy, [field]: checked })} />
          <Field label="Daily reminder hour (Nairobi)" htmlFor="daily-reminder-hour">
            <Select id="daily-reminder-hour" value={policy.hour} disabled={update.isPending}
              onChange={(event) => update.mutate({ ...policy, hour: Number(event.target.value) })}>
              {Array.from({ length: 24 }, (_, hour) => (
                <option key={hour} value={hour}>{String(hour).padStart(2, "0")}:00</option>
              ))}
            </Select>
          </Field>
        </>
      ) : null}
      {update.isError ? <Callout tone="warning">{apiErrorMessage(update.error)}</Callout> : null}
    </Card>
  );
}
