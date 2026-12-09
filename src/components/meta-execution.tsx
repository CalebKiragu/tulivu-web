import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/queries";
import { Button, Callout, Card, Field, Input, Textarea } from "./ui";

export function MetaExecution({ campaignId, version, approved }: { campaignId: string; version: number; approved: boolean }) {
  const role = useAuth().data?.auth.role;
  const cache = useQueryClient();
  const key = ["meta-execution", campaignId];
  const query = useQuery({
    queryKey: key, queryFn: () => api.metaExecution(campaignId), enabled: role === "owner" || role === "admin",
    retry: false,
  });
  const [pixelId, setPixelId] = useState("");
  const [creatives, setCreatives] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [activateConfirmed, setActivateConfirmed] = useState(false);
  const ids = creatives.split(/[\s,]+/).filter(Boolean);
  const execution = useMutation({
    mutationFn: () => api.createPausedMetaCampaign(campaignId, { version, pixelId: pixelId.trim(), creativeIds: ids, reviewedAssets: true }),
    onSettled: () => cache.invalidateQueries({ queryKey: key }),
  });
  const delivery = useMutation({
    mutationFn: (action: "activate" | "pause") => api.changeMetaDelivery(campaignId, action),
    onSettled: () => { setActivateConfirmed(false); return cache.invalidateQueries({ queryKey: key }); },
  });
  const operation = query.data?.operation;
  if (!query.data?.enabled && !operation) return null;

  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-xl">Meta campaign delivery</h2>
      <p className="max-w-prose text-sm leading-6 text-muted">
        Create real Meta resources using an active KES account, a purchase pixel, and up to five existing Meta creative IDs.
        Resources start paused.
      </p>
      {operation ? (
        <Callout tone={operation.status === "succeeded" ? "success" : "warning"}
          title={operation.status === "succeeded" ? (operation.result.delivery === "ACTIVE" ? "Campaign is active in Meta" : "Campaign is paused in Meta") : "Review execution status"}>
          <p>{operation.status === "succeeded" ? "You can check these IDs in Meta Ads Manager." : "Check saved resource IDs before attempting another execution."}</p>
          {Object.entries(operation.result.resources ?? {}).map(([label, id]) => <p key={label}>{label} · {id}</p>)}
          {operation.result.pending && <p>Pending reconciliation · {operation.result.pending}</p>}
          {operation.status === "executing" && <Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Refresh status</Button>}
        </Callout>
      ) : approved ? (
        <form className="max-w-md space-y-3" onSubmit={(event) => { event.preventDefault(); if (reviewed) execution.mutate(); }}>
          <Field label="Meta purchase pixel ID" htmlFor="meta-pilot-pixel">
            <Input id="meta-pilot-pixel" inputMode="numeric" required value={pixelId} onChange={(event) => { setReviewed(false); setPixelId(event.target.value); }} />
          </Field>
          <Field label="Existing Meta creative IDs" htmlFor="meta-pilot-creatives" hint="Enter one to five IDs separated by commas or new lines.">
            <Textarea id="meta-pilot-creatives" required value={creatives} onChange={(event) => { setReviewed(false); setCreatives(event.target.value); }} />
          </Field>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} />
            I reviewed the selected creatives and pixel, and authorize creating paused resources in Meta.
          </label>
          <Button type="submit" loading={execution.isPending} disabled={!reviewed || ids.length < 1 || ids.length > 5}>Create paused resources</Button>
        </form>
      ) : <p className="text-sm text-muted">Approve the current campaign package before sending it to Meta.</p>}
      {operation?.result.accountId && operation.status !== "delivery_updating" && (
        <div className="space-y-3">
          {approved && query.data?.deliveryEnabled && operation.status === "succeeded" && operation.result.delivery === "PAUSED" && (
            <>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={activateConfirmed} onChange={(event) => setActivateConfirmed(event.target.checked)} />
                Start delivery on Meta using this campaign’s approved lifetime budget.
              </label>
              <Button size="sm" disabled={!activateConfirmed || delivery.isPending} onClick={() => delivery.mutate("activate")}>Activate campaign</Button>
            </>
          )}
          {(operation.result.delivery === "ACTIVE" || operation.result.delivery === "UNKNOWN") && (
            <Button size="sm" variant="secondary" loading={delivery.isPending} onClick={() => delivery.mutate("pause")}>Pause delivery</Button>
          )}
        </div>
      )}
      {delivery.error && <Callout tone="danger">{apiErrorMessage(delivery.error)}</Callout>}
      {execution.error && <Callout tone="danger">{apiErrorMessage(execution.error)}</Callout>}
    </Card>
  );
}
