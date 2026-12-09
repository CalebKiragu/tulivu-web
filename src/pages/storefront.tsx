import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Button, Callout, Field, Input, PageSkeleton, Textarea, buttonClass } from "@/components/ui";
import { api, apiErrorMessage, type StorefrontContent, type StorefrontDraft } from "@/lib/api";
import { storefrontDomain, storefrontUrl } from "@/lib/storefront-host";
import { useAuth } from "@/lib/queries";

type Block = StorefrontContent["blocks"][number];

function StorefrontView({ content, checkout }: { content: StorefrontContent; checkout?: { slug: string; publishedAt: string; sameOrigin: boolean } }) {
  return (
    <article className="min-w-0 break-words bg-paper text-forest">
      <header className="space-y-4 bg-forest px-6 py-12 text-ivory sm:px-10">
        <h1 className="text-balance text-4xl font-semibold tracking-tight text-ivory">{content.name || "Your storefront"}</h1>
        {content.introduction && <p className="max-w-prose whitespace-pre-wrap">{content.introduction}</p>}
        <div className="flex flex-wrap gap-4 text-sm font-semibold">
          {content.whatsapp && <a className="underline focus-visible:outline-ivory" href={`https://wa.me/${content.whatsapp.slice(1)}`}>Enquire on WhatsApp</a>}
          {content.phone && <a className="underline focus-visible:outline-ivory" href={`tel:${content.phone}`}>Call {content.phone}</a>}
        </div>
      </header>
      {content.blocks.map((block, index) => (
        <section key={index} className="space-y-2 border-b border-line px-6 py-6 sm:px-10">
          <h2 className="text-xl font-semibold">{block.title}</h2>
          {block.type === "product" && block.price && <p className="font-medium">{block.price}</p>}
          <p className="whitespace-pre-wrap text-muted">{block.description}</p>
          {checkout && block.type === "product" && block.amountMinor !== undefined && (
            <CheckoutButton {...checkout} index={index} amountMinor={block.amountMinor} />
          )}
        </section>
      ))}
    </article>
  );
}

export function PublicStorefront({ hostSlug }: { hostSlug?: string } = {}) {
  const routeSlug = useParams().slug;
  const slug = hostSlug ?? routeSlug ?? "";
  const query = useQuery({ queryKey: ["public-storefront", slug], queryFn: () => api.publicStorefront(slug, Boolean(hostSlug)), retry: false });
  const canonical = query.data && storefrontUrl(slug, query.data.hostnameSlug);
  useEffect(() => {
    if (!hostSlug && canonical && canonical.startsWith("https://")) window.location.replace(canonical);
  }, [canonical, hostSlug]);
  return (
    <main className="mx-auto max-w-4xl sm:py-8">
      {query.isPending ? <PageSkeleton /> : query.data
        ? <StorefrontView content={query.data.content} checkout={query.data.checkoutEnabled ? {
          slug, publishedAt: query.data.publishedAt, sameOrigin: Boolean(hostSlug),
        } : undefined} />
        : <Callout title="Storefront unavailable">{apiErrorMessage(query.error)}</Callout>}
    </main>
  );
}

function CheckoutButton({ slug, publishedAt, index, amountMinor, sameOrigin }: {
  slug: string; publishedAt: string; index: number; amountMinor: number; sameOrigin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const checkout = useMutation({
    mutationFn: () => api.storefrontCheckout(slug, { email, productIndex: index, publishedAt, reference: crypto.randomUUID() }, sameOrigin),
    onSuccess: ({ checkoutUrl }) => window.location.assign(checkoutUrl),
  });
  if (!open) return <Button size="sm" onClick={() => setOpen(true)}>Buy now · KES {(amountMinor / 100).toFixed(2)}</Button>;
  return (
    <form className="max-w-sm space-y-2" onSubmit={(event) => { event.preventDefault(); checkout.mutate(); }}>
      <Field label="Email for your payment" htmlFor={`checkout-email-${index}`}>
        <Input id={`checkout-email-${index}`} type="email" maxLength={254} value={email} required
          onChange={(event) => setEmail(event.target.value)} />
      </Field>
      <Button type="submit" loading={checkout.isPending}>Continue to Paystack</Button>
      {checkout.error && <Callout tone="warning">{apiErrorMessage(checkout.error)}</Callout>}
    </form>
  );
}

export function PaymentReturn() {
  const [params] = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  const payment = useQuery({
    queryKey: ["storefront-payment", reference], queryFn: () => api.storefrontPayment(reference),
    enabled: Boolean(reference), retry: false,
    refetchInterval: (query) => query.state.data?.status === "paid" || query.state.error ? false : 3000,
  });
  return (
    <main className="mx-auto max-w-xl space-y-4 px-5 py-12">
      <h1 className="text-3xl">Payment status</h1>
      {payment.data?.status === "paid" ? <Callout tone="success">Paystack confirmed your payment.</Callout>
        : !reference || payment.error ? <Callout tone="warning">We could not find this payment reference.</Callout>
        : <Callout>Waiting for Paystack to confirm your payment.</Callout>}
    </main>
  );
}

export function StorefrontEditor() {
  const businessId = useParams().businessId ?? "";
  const role = useAuth().data?.auth.role;
  const query = useQuery({ queryKey: ["storefront", businessId], queryFn: () => api.storefront(businessId), retry: false });
  if (query.isPending) return <PageSkeleton />;
  if (!query.data) return <Callout title="Storefront could not load">{apiErrorMessage(query.error)}</Callout>;
  if (role !== "owner" && role !== "admin") return (
    <div className="space-y-4">
      <Link to="/app/businesses" className="text-sm underline">Businesses</Link>
      <Callout>Workspace owners and admins can edit and publish the storefront.</Callout>
      <StorefrontView content={query.data.draft} />
    </div>
  );
  return <Editor key={businessId} businessId={businessId} initial={query.data} />;
}

function Editor({ businessId, initial }: { businessId: string; initial: StorefrontDraft }) {
  const cache = useQueryClient();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial.draft);
  const [mobile, setMobile] = useState(true);
  const [hostname, setHostname] = useState("");
  const domain = storefrontDomain();
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved.draft);
  const action = useMutation({
    mutationFn: async (mode: "save" | "publish" | "unpublish" | "reload" | "claim") => {
      if (mode === "reload") return api.storefront(businessId);
      if (mode === "claim") return api.claimStorefrontHostname(businessId, saved.revision, hostname);
      if (mode === "save") return api.saveStorefront(businessId, saved.revision, draft);
      return api.setStorefrontPublication(businessId, saved.revision, mode === "publish");
    },
    onSuccess: (row, mode) => {
      setSaved(row);
      if (mode !== "unpublish" && mode !== "claim") setDraft(row.draft);
      cache.setQueryData(["storefront", businessId], row);
      if (row.slug) void cache.invalidateQueries({ queryKey: ["public-storefront", row.slug] });
    },
  });

  function updateBlock(index: number, block: Block) {
    setDraft({ ...draft, blocks: draft.blocks.map((item, position) => position === index ? block : item) });
  }

  function moveBlock(index: number, target: number) {
    if (target < 0 || target >= draft.blocks.length || target === index) return;
    const blocks = [...draft.blocks];
    const [block] = blocks.splice(index, 1);
    if (!block) return;
    blocks.splice(target, 0, block);
    setDraft({ ...draft, blocks });
  }

  function addBlock(type: Block["type"]) {
    const title = { product: "Product or service", about: "About us", location: "Location and hours" }[type];
    const block: Block = type === "product" ? { type, title, description: "", price: "" } : { type, title, description: "" };
    setDraft({ ...draft, blocks: [...draft.blocks, block] });
  }

  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <Link to="/app/businesses" className="text-sm underline">Businesses</Link>
        <h1 className="text-3xl font-semibold text-forest">Storefront</h1>
        <Link to={`/app/businesses/${businessId}/verification`} className="text-sm underline">Verify business for payments</Link>
        <p className="text-sm text-muted">
          {saved.publishedAt ? "Published. New edits stay in the draft until you publish again." : "Build a storefront and publish it when you’re ready."}
        </p>
        {saved.slug && saved.publishedAt && <Link to={storefrontUrl(saved.slug, saved.hostnameSlug)} target="_blank" rel="noopener" className="text-sm underline">Open published storefront</Link>}
      </header>
      {
        <section className="space-y-2 border-y border-line py-4" aria-labelledby="storefront-address">
          <h2 id="storefront-address" className="text-lg font-semibold">Storefront address</h2>
          {saved.hostnameSlug ? <p className="text-sm">{domain ? `${saved.hostnameSlug}.${domain}` : `/shop/${saved.hostnameSlug}`}</p> : (
            <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); action.mutate("claim"); }}>
              <Field label="Reserve a name" htmlFor="storefront-hostname" hint={domain ? `Your published address will end in .${domain}.` : "Choose a short, distinctive name for your storefront address."}>
                <Input id="storefront-hostname" required minLength={3} maxLength={32} value={hostname} onChange={(event) => setHostname(event.target.value)} />
              </Field>
              <Button type="submit" variant="secondary" disabled={!saved.revision || action.isPending}>Reserve address</Button>
              {!saved.revision && <p className="text-sm text-muted">Save a draft before reserving an address.</p>}
            </form>
          )}
        </section>
      }
      {action.error && <Callout tone="danger">{apiErrorMessage(action.error)} <Button size="sm" variant="secondary" onClick={() => action.mutate("reload")}>Discard edits and reload</Button></Callout>}
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); action.mutate("save"); }}>
          <fieldset disabled={action.isPending} className="space-y-4">
            <Field label="Store name" htmlFor="store-name"><Input id="store-name" required maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <Field label="Introduction" htmlFor="store-intro"><Textarea id="store-intro" maxLength={2000} value={draft.introduction} onChange={(e) => setDraft({ ...draft, introduction: e.target.value })} /></Field>
            <Field label="Phone with country code" htmlFor="store-phone"><Input id="store-phone" type="tel" placeholder="+254…" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></Field>
            <Field label="WhatsApp with country code" htmlFor="store-whatsapp"><Input id="store-whatsapp" type="tel" placeholder="+254…" value={draft.whatsapp} onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} /></Field>
            <h2 className="text-lg font-semibold text-forest">Page sections</h2>
            {draft.blocks.map((block, index) => (
              <section key={index} className="space-y-3 border-t border-line py-4"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => { event.preventDefault(); const from = event.dataTransfer.getData("application/x-tulivu-section"); if (/^\d+$/.test(from)) moveBlock(Number(from), index); }}>
                <div className="flex flex-wrap items-center gap-2">
                  <span draggable onDragStart={(event) => event.dataTransfer.setData("application/x-tulivu-section", String(index))} className="cursor-grab text-sm font-semibold">Move section</span>
                  <Button type="button" size="sm" variant="secondary" disabled={index === 0} onClick={() => moveBlock(index, index - 1)}>Up</Button>
                  <Button type="button" size="sm" variant="secondary" disabled={index === draft.blocks.length - 1} onClick={() => moveBlock(index, index + 1)}>Down</Button>
                  <Button type="button" size="sm" variant="secondary" onClick={() => setDraft({ ...draft, blocks: draft.blocks.filter((_, position) => position !== index) })}>Remove</Button>
                </div>
                <Field label="Section title" htmlFor={`title-${index}`}><Input id={`title-${index}`} required maxLength={120} value={block.title} onChange={(e) => updateBlock(index, { ...block, title: e.target.value })} /></Field>
                <Field label="Description" htmlFor={`description-${index}`}><Textarea id={`description-${index}`} maxLength={2000} value={block.description} onChange={(e) => updateBlock(index, { ...block, description: e.target.value })} /></Field>
                {block.type === "product" && <Field label="Price and availability" htmlFor={`price-${index}`}><Input id={`price-${index}`} maxLength={60} value={block.price} onChange={(e) => updateBlock(index, { ...block, price: e.target.value })} /></Field>}
                {block.type === "product" && <Field label="Online price in KES (optional)" htmlFor={`checkout-price-${index}`}>
                  <Input id={`checkout-price-${index}`} type="number" min={1} max={1_000_000} step={0.01}
                    value={block.amountMinor === undefined ? "" : block.amountMinor / 100}
                    onChange={(event) => updateBlock(index, { ...block, amountMinor: event.target.value === "" ? undefined : Math.round(Number(event.target.value) * 100) })} />
                </Field>}
              </section>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" disabled={draft.blocks.length >= 30} onClick={() => addBlock("product")}>Add product or service</Button>
              <Button type="button" variant="secondary" disabled={draft.blocks.length >= 30} onClick={() => addBlock("about")}>Add about section</Button>
              <Button type="button" variant="secondary" disabled={draft.blocks.length >= 30} onClick={() => addBlock("location")}>Add location</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
              <Button type="submit" disabled={!dirty && saved.revision > 0}>Save draft</Button>
              <Button type="button" variant="secondary" disabled={dirty || saved.revision === 0} onClick={() => action.mutate("publish")}>{saved.publishedAt ? "Publish updates" : "Publish storefront"}</Button>
              {saved.publishedAt && <Button type="button" variant="secondary" onClick={() => action.mutate("unpublish")}>Unpublish</Button>}
              <span role="status" className="text-sm text-muted">{action.isPending ? "Working…" : dirty ? "Unsaved changes" : saved.revision ? "Draft saved" : ""}</span>
            </div>
          </fieldset>
        </form>
        <section className="space-y-3 xl:sticky xl:top-20">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Preview</h2>
            <button type="button" className={buttonClass({ size: "sm", variant: "secondary" })} onClick={() => setMobile(!mobile)}>{mobile ? "Widen preview" : "Show mobile preview"}</button>
          </div>
          <div className={`mx-auto overflow-hidden rounded-xl border border-line ${mobile ? "max-w-[390px]" : ""}`}>
            <StorefrontView content={draft} />
          </div>
        </section>
      </div>
    </main>
  );
}
