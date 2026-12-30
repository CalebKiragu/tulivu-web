import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Callout, Field, Input, Skeleton } from "@/components/ui";
import { api, apiErrorMessage } from "@/lib/api";

export function BusinessWebsiteConnection({ businessId, initialUrl }: { businessId: string; initialUrl: string }) {
  const queryClient = useQueryClient();
  const key = ["business-website", businessId];
  const connection = useQuery({ queryKey: key, queryFn: () => api.businessWebsite(businessId), retry: false });
  const website = connection.data?.website;
  const [editedUrl, setEditedUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const save = useMutation({
    mutationFn: (url: string) => api.connectBusinessWebsite(businessId, url),
    onSuccess: (data) => {
      queryClient.setQueryData(key, data);
      setEditedUrl(null);
    },
  });
  const verify = useMutation({
    mutationFn: () => api.verifyBusinessWebsite(businessId),
    onSuccess: (data) => queryClient.setQueryData(key, data),
  });
  const disconnect = useMutation({
    mutationFn: () => api.disconnectBusinessWebsite(businessId),
    onSuccess: () => {
      queryClient.setQueryData(key, { website: null });
      setEditedUrl("");
    },
  });
  const busy = save.isPending || verify.isPending || disconnect.isPending;
  const error = save.error ?? verify.error ?? disconnect.error;
  const url = editedUrl ?? website?.url ?? initialUrl;

  if (connection.isPending) return <Skeleton className="mt-3 h-24" />;
  if (connection.error) return <Callout tone="warning">{apiErrorMessage(connection.error)}</Callout>;
  return (
    <section className="mt-3 space-y-3 border-t border-line pt-3" aria-label="Campaign website">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-forest">Campaign website</h3>
        {website && <Badge tone={website.verifiedAt ? "success" : "neutral"}>{website.verifiedAt ? "Verified" : "Verification pending"}</Badge>}
      </div>
      <form className="space-y-2" onSubmit={(event) => {
        event.preventDefault();
        setNotice("");
        verify.reset();
        disconnect.reset();
        save.mutate(url);
      }}>
        <Field htmlFor={`website-${businessId}`} label="Website URL" hint="Use the HTTPS address customers will visit.">
          <Input id={`website-${businessId}`} type="url" value={url}
            onChange={(event) => setEditedUrl(event.target.value)} placeholder="https://shop.example.co.ke" required />
        </Field>
        <Button type="submit" size="sm" variant="secondary" disabled={busy || !url || url === website?.url}>
          {save.isPending ? "Saving…" : website ? "Save website" : "Connect website"}
        </Button>
      </form>
      {website && !website.verifiedAt && (
        <div className="space-y-2">
          <p className="text-xs leading-relaxed text-muted">Add this TXT record with your DNS provider, then verify the website.</p>
          {([["Name", website.record.name], ["Value", website.record.value]] as const).map(([label, value]) => (
            <div key={label} className="flex min-w-0 items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-muted">{label}</div>
                <code className="block break-all text-xs text-forest">{value}</code>
              </div>
              <Button type="button" size="sm" variant="secondary" aria-label={`Copy TXT record ${label.toLowerCase()}`}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(value);
                    setNotice(`${label} copied.`);
                  } catch {
                    setNotice("Select and copy the record text.");
                  }
                }}>Copy</Button>
            </div>
          ))}
        </div>
      )}
      {website && (
        <div className="flex flex-wrap items-center gap-2">
          {!website.verifiedAt && <Button type="button" size="sm" disabled={busy} onClick={() => {
            save.reset();
            disconnect.reset();
            verify.mutate();
          }}>{verify.isPending ? "Checking DNS…" : "Verify website"}</Button>}
          <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => {
            save.reset();
            verify.reset();
            setNotice("");
            disconnect.mutate();
          }}>Disconnect</Button>
        </div>
      )}
      {error && <Callout tone="warning">{apiErrorMessage(error)}</Callout>}
      {notice && <p className="text-xs text-muted" role="status">{notice}</p>}
    </section>
  );
}
