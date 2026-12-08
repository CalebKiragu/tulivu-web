import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiErrorMessage } from "@/lib/api";
import { Button, Callout, Card, Field, Input, Textarea, Skeleton } from "@/components/ui";

const key = ["admin-announcements"] as const;

export function AdminAnnouncements() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState({ subject: "", body: "" });
  const [confirmed, setConfirmed] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const query = useQuery({ queryKey: key, queryFn: api.adminAnnouncements, refetchInterval: 5000 });
  const queue = useMutation({
    mutationFn: api.queueAdminAnnouncement,
    onSuccess: () => {
      setDraft({ subject: "", body: "" });
      setConfirmed(false);
      setRequestId(crypto.randomUUID());
      return queryClient.invalidateQueries({ queryKey: key });
    },
  });
  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-lg text-forest">Send a product update</h2>
      {query.isPending ? <Skeleton className="h-32" /> : null}
      {query.isError ? (
        <Button variant="secondary" onClick={() => void query.refetch()}>Retry update history</Button>
      ) : null}
      {query.data ? (
        <>
          <p className="text-sm text-muted">{query.data.eligible} verified recipients currently opted in to product updates.</p>
          {!query.data.deliveryConfigured ? <Callout tone="warning">Email delivery needs configuration.</Callout> : null}
          <form className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            if (confirmed && !queue.isPending && query.data?.deliveryConfigured && query.data.eligible > 0) {
              queue.mutate({ id: requestId, subject: draft.subject.trim(), body: draft.body.trim() });
            }
          }}>
            <Field label="Subject" htmlFor="announcement-subject">
              <Input id="announcement-subject" maxLength={120} required value={draft.subject} disabled={queue.isPending || queue.isError}
                onChange={(event) => { setDraft({ ...draft, subject: event.target.value }); setConfirmed(false); }} />
            </Field>
            <Field label="Message" htmlFor="announcement-body">
              <Textarea id="announcement-body" maxLength={4000} rows={6} required value={draft.body} disabled={queue.isPending || queue.isError}
                onChange={(event) => { setDraft({ ...draft, body: event.target.value }); setConfirmed(false); }} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
              I reviewed this email and authorize sending it to currently eligible users.
            </label>
            <Button type="submit" loading={queue.isPending}
              disabled={!confirmed || !draft.subject.trim() || !draft.body.trim() || !query.data.eligible || !query.data.deliveryConfigured}>
              Queue email
            </Button>
          </form>
          {queue.isSuccess ? <Callout tone="success">Update queued for delivery.</Callout> : null}
          {queue.isError ? <Callout tone="warning">{apiErrorMessage(queue.error)} Retry to check the same request.</Callout> : null}
          {query.data.recent.length > 0 ? (
            <div className="space-y-2 border-t border-line pt-4">
              <h3 className="text-sm font-semibold text-forest">Recent updates</h3>
              {query.data.recent.map((item) => (
                <div key={item.id} className="flex flex-wrap justify-between gap-2 text-xs">
                  <span className="font-medium text-forest">{item.subject}</span>
                  <span className="text-muted">{item.deliveries.map((delivery) => `${delivery.total} ${delivery.status}`).join(" · ") || "No recipients"}</span>
                </div>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}
