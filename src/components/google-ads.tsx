import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiErrorMessage, apiUrl } from "@/lib/api";
import { useAuth } from "@/lib/queries";
import { Button, Callout, Card, Field, Input, Select, Textarea, buttonClass } from "./ui";

export function GoogleAdsAccount() {
  const auth = useAuth().data?.auth;
  const allowed = auth?.role === "owner" || auth?.role === "admin";
  const cache = useQueryClient();
  const key = ["google-ads-account", auth?.organizationId];
  const customerKey = ["google-ads-customers", auth?.organizationId];
  const account = useQuery({ queryKey: key, queryFn: api.googleAdsAccount, enabled: allowed, retry: false });
  const customers = useQuery({
    queryKey: customerKey, queryFn: api.googleAdsCustomers, enabled: allowed && Boolean(account.data?.connected), retry: false,
  });
  const metrics = useQuery({
    queryKey: ["google-ads-metrics", auth?.organizationId, account.data?.customerId], queryFn: api.googleAdsMetrics,
    enabled: allowed && Boolean(account.data?.customerId), retry: false, staleTime: 60_000,
  });
  const [selected, setSelected] = useState("");
  const change = useMutation({
    mutationFn: (customerId: string) => customerId ? api.googleAdsSelect(customerId) : api.googleAdsDisconnect(),
    onSuccess: async () => {
      setSelected("");
      await cache.invalidateQueries({ queryKey: key });
      cache.removeQueries({ queryKey: customerKey, type: "inactive" });
    },
  });
  if (!allowed) return null;
  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-xl">Google Ads account</h2>
      {account.isPending && <p className="text-sm text-muted">Checking account access…</p>}
      {account.error || customers.error || change.error ? <Callout tone="warning">{apiErrorMessage(account.error ?? customers.error ?? change.error)}</Callout> : null}
      {account.data && !account.data.configured && <p className="text-sm text-muted">Google Ads linking is unavailable in this environment.</p>}
      {account.data?.configured && (
        <a href={apiUrl("/api/platforms/google-ads/connect")} className={buttonClass({ variant: "secondary" })}>
          {account.data.connected ? "Reconnect Google Ads" : "Connect Google Ads"}
        </a>
      )}
      {account.data?.connected && (
        <>
          <Field label="Google Ads customer account" htmlFor="google-ads-customer" hint="Choose an active client account you can access directly.">
            <Select id="google-ads-customer" value={selected || account.data.customerId || ""} onChange={(event) => setSelected(event.target.value)}>
              <option value="">Choose an account</option>
              {customers.data?.customers.map((id) => <option key={id} value={id}>{id}</option>)}
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button disabled={!selected || change.isPending} onClick={() => change.mutate(selected)}>Select account</Button>
            <Button variant="secondary" disabled={change.isPending} onClick={() => change.mutate("")}>Disconnect</Button>
          </div>
        </>
      )}
      {metrics.error && <Callout tone="warning">{apiErrorMessage(metrics.error)} <Button size="sm" variant="secondary" onClick={() => void metrics.refetch()}>Retry report</Button></Callout>}
      {metrics.data && (
        <section className="space-y-2 border-t border-line pt-3">
          <h3 className="text-base">Last 7 days</h3>
          {metrics.data.rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[28rem] text-left text-sm">
                <thead><tr><th scope="col">Date</th><th scope="col">Impressions</th><th scope="col">Clicks</th><th scope="col">Spend</th><th scope="col">Conversions</th></tr></thead>
                <tbody>
                  {metrics.data.rows.map((row) => (
                    <tr key={row.day} className="border-t border-line">
                      <th scope="row" className="py-2 font-medium">{row.day}</th>
                      <td>{row.impressions.toLocaleString()}</td>
                      <td>{row.clicks.toLocaleString()}</td>
                      <td>{metrics.data?.currency} {(row.costMicros / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                      <td>{row.conversions.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-muted">Google Ads reported no activity for this period.</p>}
        </section>
      )}
    </Card>
  );
}

export function GoogleAdsExecution({ campaignId, version, approved }: { campaignId: string; version: number; approved: boolean }) {
  const role = useAuth().data?.auth.role;
  const cache = useQueryClient();
  const key = ["google-execution", campaignId];
  const query = useQuery({ queryKey: key, queryFn: () => api.googleAdsExecution(campaignId), enabled: role === "owner" || role === "admin", retry: false });
  const [keywords, setKeywords] = useState("");
  const [headlines, setHeadlines] = useState("");
  const [descriptions, setDescriptions] = useState("");
  const [maxCpc, setMaxCpc] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [confirmedDelivery, setConfirmedDelivery] = useState(false);
  const lines = (value: string) => value.split("\n").map((line) => line.trim()).filter(Boolean);
  const execute = useMutation({
    mutationFn: () => api.createPausedGoogleCampaign(campaignId, {
      version, keywords: lines(keywords), headlines: lines(headlines), descriptions: lines(descriptions),
      maxCpcMicros: Math.round(Number(maxCpc) * 1_000_000), reviewed: true,
    }),
    onSettled: () => cache.invalidateQueries({ queryKey: key }),
  });
  const delivery = useMutation({
    mutationFn: (action: "activate" | "pause") => api.changeGoogleDelivery(campaignId, action),
    onSettled: () => { setConfirmedDelivery(false); return cache.invalidateQueries({ queryKey: key }); },
  });
  const operation = query.data?.operation;
  if (!query.data?.enabled && !operation) return null;
  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-xl">Google Search campaign</h2>
      {operation ? (
        <Callout tone={operation.status === "succeeded" ? "success" : "warning"}>
          {operation.result.campaign ? `${operation.result.status === "ACTIVE" ? "Active campaign" : operation.result.status === "PAUSED" ? "Paused campaign" : "Check delivery status"} · ${operation.result.campaign}` : "Check the execution record and Google Ads before trying again."}
        </Callout>
      ) : approved ? (
        <form className="max-w-md space-y-3" onSubmit={(event) => { event.preventDefault(); if (reviewed) execute.mutate(); }}>
          <Field label="Search keywords" htmlFor="google-keywords" hint="Use one phrase per line, up to 30.">
            <Textarea id="google-keywords" value={keywords} required onChange={(event) => { setReviewed(false); setKeywords(event.target.value); }} />
          </Field>
          <Field label="Headlines" htmlFor="google-headlines" hint="Enter three lines of up to 30 characters.">
            <Textarea id="google-headlines" value={headlines} required onChange={(event) => { setReviewed(false); setHeadlines(event.target.value); }} />
          </Field>
          <Field label="Descriptions" htmlFor="google-descriptions" hint="Enter two lines of up to 90 characters.">
            <Textarea id="google-descriptions" value={descriptions} required onChange={(event) => { setReviewed(false); setDescriptions(event.target.value); }} />
          </Field>
          <Field label="Maximum bid per click in KES" htmlFor="google-cpc">
            <Input id="google-cpc" type="number" min={0.01} step={0.01} value={maxCpc} required onChange={(event) => { setReviewed(false); setMaxCpc(event.target.value); }} />
          </Field>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} />
            I reviewed the keywords, ad copy and bid for the approved campaign.
          </label>
          <Button type="submit" loading={execute.isPending} disabled={!reviewed}>Create paused Search campaign</Button>
        </form>
      ) : <p className="text-sm text-muted">Approve the current campaign package before sending it to Google Ads.</p>}
      {operation?.result.campaign && operation.status !== "delivery_updating" && (
        <div className="space-y-3">
          {approved && query.data?.deliveryEnabled && operation.status === "succeeded" && operation.result.status === "PAUSED" && (
            <>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={confirmedDelivery} onChange={(event) => setConfirmedDelivery(event.target.checked)} />
                Start Search ad delivery using the approved campaign budget.
              </label>
              <Button size="sm" disabled={!confirmedDelivery || delivery.isPending} onClick={() => delivery.mutate("activate")}>Activate Search campaign</Button>
            </>
          )}
          {(operation.result.status === "ACTIVE" || operation.result.status === "UNKNOWN") && (
            <Button size="sm" variant="secondary" loading={delivery.isPending} onClick={() => delivery.mutate("pause")}>Pause Search delivery</Button>
          )}
        </div>
      )}
      {delivery.error && <Callout tone="danger">{apiErrorMessage(delivery.error)}</Callout>}
      {execute.error && <Callout tone="danger">{apiErrorMessage(execute.error)}</Callout>}
    </Card>
  );
}
