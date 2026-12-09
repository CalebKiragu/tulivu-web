import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Callout, Field, Input, PageSkeleton, Select, Textarea } from "@/components/ui";
import { api, apiErrorMessage, apiUrl, type MerchantVerificationInput, type MerchantVerificationRow } from "@/lib/api";

async function readPdf(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0 || file.size > 512 * 1024) {
    throw new Error("Each document must be a PDF of up to 512 KB.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") throw new Error("Choose a PDF document.");
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

const statuses: Record<string, string> = {
  pending: "Awaiting review", approved: "Approved for settlement",
  changes_requested: "Changes requested", suspended: "Settlement suspended",
};

export function MerchantVerificationPage() {
  const businessId = useParams().businessId ?? "";
  const client = useQueryClient();
  const key = ["merchant-verification", businessId];
  const query = useQuery({ queryKey: key, queryFn: () => api.merchantVerification(businessId), retry: false });
  const [type, setType] = useState<MerchantVerificationInput["businessType"]>("sole_proprietor");
  const submit = useMutation({
    mutationFn: async (form: FormData) => {
      const [registration, identity, directors] = await Promise.all([
        readPdf(form.get("registration")), readPdf(form.get("identity")),
        type === "company" ? readPdf(form.get("directors")) : undefined,
      ]);
      return api.submitMerchantVerification(businessId, {
        businessType: type, documents: { registration, identity, directors }, authorized: true,
        legalName: String(form.get("legalName")), registrationNumber: String(form.get("registrationNumber")),
        taxNumber: String(form.get("taxNumber")), registeredAddress: String(form.get("registeredAddress")),
        representativeName: String(form.get("representativeName")),
      });
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  if (query.isPending) return <PageSkeleton />;
  if (!query.data) return <Callout tone="danger">{apiErrorMessage(query.error)}</Callout>;
  const { enabled, status, note } = query.data;

  return (
    <div className="max-w-2xl space-y-5">
      <Link to={`/app/businesses/${businessId}/storefront`} className="text-sm underline">Back to storefront</Link>
      <h1 className="text-3xl">Verify your business</h1>
      <p className="text-sm leading-6 text-muted">This review checks who operates the business and where Paystack will settle payments.</p>
      {status && <Callout title={statuses[status] ?? status}>{note || "You can check your current review status here."}</Callout>}
      {!enabled ? <Callout tone="warning">Secure document uploads are unavailable in this environment.</Callout>
        : (!status || status === "changes_requested") && (
          <form onSubmit={(event) => { event.preventDefault(); submit.mutate(new FormData(event.currentTarget)); }}>
            <fieldset disabled={submit.isPending} className="space-y-5">
              <Field label="Business type" htmlFor="verification-type">
                <Select id="verification-type" value={type} onChange={(event) => setType(event.target.value as typeof type)}>
                  <option value="sole_proprietor">Kenyan registered sole proprietor</option>
                  <option value="company">Kenyan registered company</option>
                </Select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                {([
                  ["legalName", "Registered business name", 180],
                  ["representativeName", "Authorized representative’s legal name", 180],
                  ["registrationNumber", "Registration number", 100],
                  ["taxNumber", "KRA PIN", 100],
                ] as const).map(([id, label, max]) => (
                  <Field key={id} label={label} htmlFor={id}><Input id={id} name={id} required maxLength={max} /></Field>
                ))}
              </div>
              <Field label="Registered business address" htmlFor="registeredAddress">
                <Textarea id="registeredAddress" name="registeredAddress" required maxLength={500} />
              </Field>
              <div className="space-y-4 border-t border-line pt-4">
                <h2 className="text-lg">Supporting documents</h2>
                <p className="text-sm text-muted">Upload PDFs up to 512 KB each. Only authorized reviewers can download them.</p>
                <Field label="Registration or incorporation certificate" htmlFor="registration"><Input id="registration" name="registration" type="file" accept="application/pdf" required /></Field>
                <Field label="Representative’s national ID or passport" htmlFor="identity"><Input id="identity" name="identity" type="file" accept="application/pdf" required /></Field>
                {type === "company" && <Field label="Company CR-12" htmlFor="directors"><Input id="directors" name="directors" type="file" accept="application/pdf" required /></Field>}
              </div>
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" required /> I am authorized to submit these details and documents.</label>
              {submit.error && <Callout tone="danger">{apiErrorMessage(submit.error)}</Callout>}
              <Button type="submit" loading={submit.isPending}>Submit for review</Button>
            </fieldset>
          </form>
        )}
    </div>
  );
}

export function MerchantVerificationQueue() {
  const [selected, setSelected] = useState<MerchantVerificationRow | null>(null);
  const client = useQueryClient();
  const key = ["admin-merchant-verifications"];
  const list = useQuery({ queryKey: key, queryFn: api.adminMerchantVerifications, refetchInterval: 15_000 });
  return (
    <section className="space-y-4 border-t border-line pt-6" id="merchant-verifications">
      <h2 className="text-xl">Merchant verification</h2>
      {list.error ? <Callout tone="danger">{apiErrorMessage(list.error)}</Callout> : null}
      {list.data?.rows.length === 0 && <p className="text-sm text-muted">No applications yet.</p>}
      <ul className="divide-y divide-line">
        {list.data?.rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <span>{row.legalName} · {statuses[row.status] ?? row.status}</span>
            <Button size="sm" variant="secondary" onClick={() => setSelected(row)}>Review details</Button>
          </li>
        ))}
      </ul>
      {selected && <Review key={selected.id} row={selected} onDone={() => { setSelected(null); void client.invalidateQueries({ queryKey: key }); }} />}
    </section>
  );
}

function Review({ row, onDone }: { row: MerchantVerificationRow; onDone: () => void }) {
  const detail = useQuery({ queryKey: ["merchant-review", row.id], queryFn: () => api.adminMerchantVerification(row.id), gcTime: 0, retry: false });
  const [subaccount, setSubaccount] = useState("");
  const [note, setNote] = useState("");
  const decision = useMutation({
    mutationFn: (value: "approved" | "changes_requested" | "suspended") => api.reviewMerchantVerification(row.id,
      value === "approved" ? { decision: value, subaccount: subaccount.trim() } : { decision: value, note: note.trim() }),
    onSuccess: onDone,
  });
  return (
    <div className="space-y-4 rounded-xl border border-line bg-paper p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg">{row.legalName}</h3><Button size="sm" variant="secondary" onClick={onDone}>Close review</Button>
      </div>
      {detail.isPending && <PageSkeleton />}
      {detail.error && <Callout tone="danger">{apiErrorMessage(detail.error)}</Callout>}
      {detail.data && (
        <>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Representative</dt><dd>{detail.data.details.representativeName}</dd></div>
            <div><dt className="text-muted">Registration number</dt><dd>{detail.data.details.registrationNumber}</dd></div>
            <div><dt className="text-muted">KRA PIN</dt><dd>{detail.data.details.taxNumber}</dd></div>
            <div><dt className="text-muted">Registered address</dt><dd>{detail.data.details.registeredAddress}</dd></div>
          </dl>
          <ul className="flex flex-wrap gap-3 text-sm">
            {detail.data.documents.map((type) => (
              <li key={type}><a className="underline" href={apiUrl(`/api/admin/merchant-verifications/${row.id}/documents/${type}`)}>Download {type} PDF</a></li>
            ))}
          </ul>
          {row.status === "pending" && (
            <div className="space-y-2">
              <Field label="Verified KES Paystack subaccount" htmlFor="subaccount">
                <Input id="subaccount" placeholder="ACCT_…" value={subaccount} onChange={(event) => setSubaccount(event.target.value)} />
              </Field>
              <Button disabled={!subaccount.trim() || decision.isPending} onClick={() => decision.mutate("approved")}>Approve settlement</Button>
            </div>
          )}
          {["pending", "approved"].includes(row.status) && (
            <div className="space-y-2">
              <Field label="Note to the merchant" htmlFor="review-note">
                <Textarea id="review-note" value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} />
              </Field>
              <Button variant="secondary" disabled={!note.trim() || decision.isPending}
                onClick={() => decision.mutate(row.status === "approved" ? "suspended" : "changes_requested")}>
                {row.status === "approved" ? "Suspend settlement" : "Request changes"}
              </Button>
            </div>
          )}
          {decision.error && <Callout tone="danger">{apiErrorMessage(decision.error)}</Callout>}
        </>
      )}
    </div>
  );
}
