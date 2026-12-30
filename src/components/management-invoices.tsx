import { useMutation, useQuery } from "@tanstack/react-query";
import { Button, Callout } from "@/components/ui";
import { api, apiErrorMessage } from "@/lib/api";

const usd = new Intl.NumberFormat("en", { style: "currency", currency: "USD" });
const money = (cents: number) => usd.format(cents / 100);

export function ManagementInvoices({ accountId }: { accountId: string }) {
  const query = useQuery({
    queryKey: ["management-invoices", accountId],
    queryFn: api.managementInvoices,
  });
  const checkout = useMutation({
    mutationFn: api.payManagementInvoice,
    onSuccess: ({ checkoutUrl }) => window.location.assign(checkoutUrl),
  });
  return (
    <section className="space-y-3 border-t border-line pt-4" aria-labelledby="management-invoice-heading">
      <h3 id="management-invoice-heading" className="text-lg font-semibold text-forest">Ad management invoices</h3>
      <p className="text-sm text-muted">Tulivu reconciles your workspace’s ad spend monthly. Paystack collects the management fee. Your ad platforms bill the ad spend directly.</p>
      {query.isPending && <p role="status" className="text-sm text-muted">Loading invoices…</p>}
      {(query.error || checkout.error) && <Callout tone="warning">{apiErrorMessage(query.error ?? checkout.error)}</Callout>}
      {query.data?.invoices.length === 0 && <p className="text-sm text-muted">No months have been finalized yet.</p>}
      <ul className="divide-y divide-line">
        {query.data?.invoices.map((invoice) => (
          <li key={invoice.reference} className="space-y-2 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-forest">{invoice.month}</h4>
              {invoice.status === "paid" ? <span className="text-sm">Paid</span>
                : invoice.status ? <span className="text-sm">Checkout started</span>
                  : query.data.checkoutAvailable && (
                    <Button size="sm" variant="secondary" disabled={checkout.isPending} onClick={() => checkout.mutate(invoice.reference)}>Pay management fee</Button>
                  )}
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
              <div><dt className="text-muted">Ad spend</dt><dd>{money(invoice.spendCents)}</dd></div>
              <div><dt className="text-muted">Management fee</dt><dd>{money(invoice.feeCents)}</dd></div>
              <div><dt className="text-muted">Effective rate</dt><dd>{invoice.spendCents ? `${(100 * invoice.feeCents / invoice.spendCents).toFixed(2)}%` : "—"}</dd></div>
              <div><dt className="text-muted">Spend + fee</dt><dd>{money(invoice.spendCents + invoice.feeCents)}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}
