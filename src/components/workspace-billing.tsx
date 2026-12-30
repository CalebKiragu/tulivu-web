import { ManagementInvoices } from "@/components/management-invoices";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button, Callout, Field, Select, Skeleton } from "@/components/ui";
import { api, apiErrorMessage, type StorefrontPublicationRequest } from "@/lib/api";
import { countries, detectedCountry } from "@/lib/countries";
import { useAuth } from "@/lib/queries";

function formatPrice(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency, currencyDisplay: "code" }).format(amount);
}

export function WorkspaceBilling({ publication }: { publication?: StorefrontPublicationRequest } = {}) {
  const account = useAuth().data?.auth;
  const canManage = account?.role === "owner" || account?.role === "admin";
  const [chosenCountry, setChosenCountry] = useState("");
  const [deviceCountry] = useState(detectedCountry);
  const country = chosenCountry || deviceCountry || account?.user.countryCode || "";
  const [now, setNow] = useState(Date.now);
  const params = new URLSearchParams(window.location.search);
  const returning = !publication && params.get("billing") === "return";
  const returnedReference = params.get("reference") ?? params.get("trxref");
  useEffect(() => {
    if (returning && canManage) document.getElementById("billing")?.scrollIntoView();
  }, [returning, canManage]);
  const billing = useQuery({
    queryKey: ["workspace-billing", account?.ownerId, country],
    queryFn: () => api.workspaceBilling(country),
    enabled: canManage,
    refetchInterval: (query) => returning && query.state.data?.payments.some((payment) => payment.reference === returnedReference && payment.status === "pending") ? 4000 : false,
  });
  const quote = useMutation({ mutationFn: api.quoteWorkspaceCheckout });
  const checkout = useMutation({
    mutationFn: (reference: string) => api.startWorkspaceCheckout(reference, publication),
    onSuccess: ({ checkoutUrl }) => window.location.assign(checkoutUrl),
  });
  const smoke = useMutation({ mutationFn: () => api.startLivePaymentSmoke(publication), onSuccess: ({ checkoutUrl }) => window.location.assign(checkoutUrl) });
  const manage = useMutation({
    mutationFn: api.manageWorkspaceSubscription,
    onSuccess: ({ url }) => window.location.assign(url),
  });
  const currentQuote = quote.variables === country ? quote.data : undefined;
  useEffect(() => {
    if (!currentQuote) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [currentQuote]);
  const quoteSeconds = currentQuote ? Math.max(0, Math.ceil((Date.parse(currentQuote.expiresAt) - now) / 1000)) : 0;
  if (!canManage) return null;
  const data = billing.data;
  return (
    <section id={publication ? undefined : "billing"} aria-label={publication ? "Basic checkout" : "Workspace billing"}
      className={publication ? "space-y-4" : "space-y-3 rounded-xl border border-line bg-paper p-5"}>
      {!publication && <h2 className="text-xl font-semibold text-forest">Workspace billing</h2>}
      <div className="max-w-xs">
        <Field label="Pricing country" htmlFor="billing-country">
          <Select id="billing-country" value={country} disabled={checkout.isPending} onChange={(event) => {
            setChosenCountry(event.target.value);
            quote.reset();
            checkout.reset();
          }}>
            <option value="" disabled>Select your country</option>
            {countries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </Select>
        </Field>
      </div>
      {billing.isPending && <Skeleton className="h-6 w-32" />}
      {billing.error && <Callout tone="warning">{apiErrorMessage(billing.error)}</Callout>}
      {data && (
        <>
          {data.liveSmokeAvailable && (
            <div className="space-y-2 border-b border-line pb-3">
              <p className="text-sm text-muted">Pay KES 3 once to activate Basic for 30 days.</p>
              <Button disabled={smoke.isPending} onClick={() => smoke.mutate()}>Open KES 3 test checkout</Button>
              {smoke.error && <Callout tone="warning">{apiErrorMessage(smoke.error)}</Callout>}
            </div>
          )}
          {data.offer && <p className="text-lg font-semibold text-forest">About {formatPrice(data.offer.localAmount, data.offer.currency)} / month</p>}
          {(data.offer?.rateSource === "exchange-rate-api" || currentQuote?.rateSource === "exchange-rate-api") && (
            <a className="block text-xs text-muted underline underline-offset-2" href="https://www.exchangerate-api.com"
              target="_blank" rel="noopener noreferrer">Rates By Exchange Rate API</a>
          )}
          <p className="text-sm text-muted">Basic renews monthly in USD until cancelled. {publication ? "Paystack shows your final charge at checkout." : "Your payment provider determines the final amount debited in your currency. Meta and Google ad spend is billed separately."}</p>
          {data.testBasicExpiresAt && <p className="text-sm text-forest">Basic test access through {new Date(data.testBasicExpiresAt).toLocaleDateString()}. This pass does not renew.</p>}
          {data.subscription ? (
            <div className="space-y-2">
              <p className="text-sm text-forest">Subscription · {data.subscription.status.replaceAll("_", " ")} · {formatPrice(data.subscription.amountMinor / 100, "USD")} / month</p>
              {data.subscription.canManage && <Button variant="secondary" disabled={manage.isPending} onClick={() => manage.mutate()}>Manage on Paystack</Button>}
              {manage.error && <Callout tone="warning">{apiErrorMessage(manage.error)}</Callout>}
            </div>
          ) : !data.checkoutAvailable ? <p className="text-sm text-muted">{publication ? "Monthly checkout is currently unavailable. Your storefront draft is saved." : "Checkout or a current local exchange rate is unavailable."}</p>
            : currentQuote && quoteSeconds > 0 ? (
              <div className="space-y-2 border-t border-line pt-3">
                <p className="text-sm font-semibold text-forest">{formatPrice(currentQuote.amountMinor / 100, currentQuote.chargeCurrency)}
                  {" · About "}{formatPrice(currentQuote.localAmount, currentQuote.currency)}</p>
                <p className="text-xs text-muted">Start checkout within {quoteSeconds}s. Paystack will renew this amount monthly until cancelled.</p>
                <Button onClick={() => checkout.mutate(currentQuote.reference)} disabled={checkout.isPending}>
                  {checkout.isPending ? "Opening Paystack…" : "Continue to Paystack"}
                </Button>
              </div>
            ) : <Button onClick={() => quote.mutate(country)} disabled={quote.isPending || !country}>
              {quote.isPending ? "Getting quote…" : currentQuote ? "Refresh expired quote" : "Get payment quote"}
            </Button>}
          {(checkout.error || quote.error) && <Callout tone="warning">{apiErrorMessage(checkout.error ?? quote.error)}</Callout>}
          {!publication && data.payments.length > 0 && (
            <>
              <h3 className="pt-2 text-base font-semibold text-forest">Recent payments</h3>
              <ul className="divide-y divide-line border-y border-line">
                {data.payments.map((payment) => <li key={payment.reference} className="flex justify-between gap-3 py-2 text-sm">
                  <span>{formatPrice(payment.amountMinor / 100, payment.currency)}</span>
                  <span className="text-muted">{payment.status === "paid" ? "Paid" : payment.status === "pending" ? "Awaiting confirmation" : "Checkout incomplete"}</span>
                </li>)}
              </ul>
            </>
          )}
        </>
      )}
      {!publication && account && <ManagementInvoices accountId={account.organizationId} />}
    </section>
  );
}
