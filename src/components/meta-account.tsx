import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/queries";
import { api, apiErrorMessage, apiUrl, ApiClientError } from "@/lib/api";
import { Badge, Button, Callout, Card, Field, Select, Skeleton, buttonClass } from "@/components/ui";

export function MetaAccount() {
  const client = useQueryClient();
  const organization = useAuth().data?.auth.organization.id;
  const base = ["meta-account", organization] as const;
  const [params] = useSearchParams();
  const outcome = params.get("meta");
  const status = useQuery({ queryKey: [...base, "status"], queryFn: api.metaConnection });
  const detail = status.data;
  const usable = Boolean(detail?.configured && detail.connected && detail.canManage && !detail.reconnectRequired);
  const accounts = useQuery({ queryKey: [...base, "accounts"], queryFn: api.metaAccounts, enabled: usable, retry: false });
  const metrics = useQuery({
    queryKey: [...base, "metrics", detail?.accountId],
    queryFn: api.metaMetrics,
    enabled: usable && Boolean(detail?.accountId),
    retry: false,
  });
  const choose = useMutation({
    mutationFn: api.metaSelectAccount,
    onSuccess: () => client.invalidateQueries({ queryKey: [...base, "status"] }),
  });
  const disconnect = useMutation({
    mutationFn: api.metaDisconnect,
    onSuccess: () => {
      client.removeQueries({ queryKey: [...base, "metrics"] });
      client.removeQueries({ queryKey: [...base, "accounts"] });
      return client.invalidateQueries({ queryKey: [...base, "status"] });
    },
  });

  const disconnectedError = [accounts.error, metrics.error].some(
    (error) => error instanceof ApiClientError && error.code === "meta_reconnect",
  );
  const reconnect = detail?.reconnectRequired || disconnectedError;

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg text-forest">Meta Ads</h2>
        {detail ? (
          <Badge tone={usable && !reconnect ? "success" : "neutral"}>
            {reconnect ? "Reconnect required" : usable ? "Connected" : "Not connected"}
          </Badge>
        ) : null}
      </div>
      {status.isPending ? <Skeleton className="h-16" /> : null}
      {status.isError ? (
        <Button variant="secondary" onClick={() => void status.refetch()}>Retry Meta status</Button>
      ) : null}
      {outcome === "cancelled" || outcome === "failed" ? (
        <Callout tone="warning">
          {outcome === "cancelled" ? "Meta linking was cancelled." : "Meta linking could not be completed. Check the assets you shared and try again."}
        </Callout>
      ) : null}
      {detail && !detail.canManage ? <p className="text-sm text-muted">A workspace owner or admin can manage this connection.</p> : null}
      {detail?.canManage && !detail.configured ? <p className="text-sm text-muted">Meta Login needs to be configured for this environment.</p> : null}
      {detail?.canManage && detail.configured ? (
        <div className="flex flex-wrap gap-2">
          <a href={apiUrl("/api/platforms/meta/connect")} className={buttonClass({ variant: "primary", size: "sm" })}>
            {detail.connected ? "Reconnect Meta" : "Connect Meta"}
          </a>
          {detail.connected ? (
            <Button size="sm" variant="secondary" loading={disconnect.isPending} onClick={() => disconnect.mutate()}>
              Disconnect
            </Button>
          ) : null}
        </div>
      ) : null}
      {disconnect.isError || choose.isError ? <Callout tone="warning">{apiErrorMessage(disconnect.error ?? choose.error)}</Callout> : null}
      {usable && !reconnect ? (
        <>
          {accounts.isPending ? <Skeleton className="h-10" /> : null}
          {accounts.isError ? <Callout tone="warning">{apiErrorMessage(accounts.error)}</Callout> : null}
          {accounts.data?.accounts.length === 0 ? (
            <p className="text-sm text-muted">Meta did not share any ad accounts. Reconnect and grant access to the account you want to use.</p>
          ) : null}
          {accounts.data && accounts.data.accounts.length > 0 ? (
            <Field label="Ad account" htmlFor="meta-ad-account">
              <Select id="meta-ad-account" value={detail?.accountId ?? ""} disabled={choose.isPending || disconnect.isPending}
                onChange={(event) => { if (event.target.value) choose.mutate(event.target.value); }}>
                <option value="">Select an account</option>
                {accounts.data.accounts.map((account) => (
                  <option key={account.id} value={account.id}>{account.name} ({account.currency})</option>
                ))}
              </Select>
            </Field>
          ) : null}
          {detail?.accountId && metrics.isPending ? <Skeleton className="h-32" /> : null}
          {metrics.isError ? (
            <div className="space-y-2">
              <Callout tone="warning">{apiErrorMessage(metrics.error)}</Callout>
              <Button variant="secondary" size="sm" onClick={() => void metrics.refetch()}>Retry metrics</Button>
            </div>
          ) : null}
          {metrics.data ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-forest">Last 7 days</h3>
              <p className="text-xs text-muted">{metrics.data.account.currency} · {metrics.data.account.timezone_name}</p>
              {metrics.data.rows.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full whitespace-nowrap text-left text-xs">
                    <thead><tr className="border-b border-line text-muted">
                      {["Date", "Spend", "Impressions", "Link clicks", "Website purchases"].map((field) => (
                        <th key={field} scope="col" className="px-2 py-2 font-medium">{field}</th>
                      ))}
                    </tr></thead>
                    <tbody>{metrics.data.rows.map((row) => (
                      <tr key={row.date_start} className="border-b border-line">
                        <td className="px-2 py-2">{row.date_start}</td>
                        <td className="px-2 py-2">{row.spend}</td>
                        <td className="px-2 py-2">{row.impressions}</td>
                        <td className="px-2 py-2">{row.inline_link_clicks ?? "—"}</td>
                        <td className="px-2 py-2">{row.actions?.find((action) => action.action_type === "offsite_conversion.fb_pixel_purchase")?.value ?? "—"}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : <p className="text-sm text-muted">Meta returned no delivery for this period.</p>}
            </div>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}
