import { MediaGrid } from "@/components/storefront-media-grid";
import { memo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "react-router-dom";
import { BadgeCheck } from "lucide-react";
import { Button, Callout, Field, Input, PageSkeleton } from "@/components/ui";
import { api, apiErrorMessage, apiUrl, type StorefrontContent, type StorefrontTheme } from "@/lib/api";

export const defaultStorefrontTheme: StorefrontTheme = {
  accent: "#073e36", surface: "#fffdf6", font: "classic", scale: "standard",
  alignment: "start", galleryPosition: "after", bannerPosition: "center",
};

function textOn(color: string) {
  const luminance = [0.2126, 0.7152, 0.0722].reduce((sum, weight, channel) => {
    const index = channel * 2 + 1;
    const value = Number.parseInt(color.slice(index, index + 2), 16) / 255;
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return sum + linear * weight;
  }, 0);
  return luminance >= 0.179 ? "#000000" : "#ffffff";
}

const fonts = {
  classic: { body: "var(--font-sans)", heading: "var(--font-display)" },
  sans: { body: "var(--font-sans)", heading: "var(--font-sans)" },
  serif: { body: "Georgia, serif", heading: "Georgia, serif" },
};
const scales = { compact: 0.875, standard: 1, large: 1.125 };
const alignment = { start: "text-start items-start", center: "text-center items-center", end: "text-end items-end" };
const mediaLayouts = { below: "flex-col", above: "flex-col-reverse", side: "flex-col @xl:flex-row" };

export const StorefrontView = memo(function StorefrontView({ content, checkout, mediaUrl, verified }: {
  content: StorefrontContent;
  mediaUrl: (id: string) => string;
  verified?: boolean;
  checkout?: { slug: string; publishedAt: string; sameOrigin: boolean };
}) {
  const theme = content.theme ?? defaultStorefrontTheme;
  const font = fonts[theme.font];
  const size = scales[theme.scale];
  const heading = { fontFamily: font.heading, color: "inherit" };
  const name = content.name.trim() || "Your storefront";
  const initials = name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
  const gallery = content.gallery?.length ? (
    <section className="space-y-4 border-t border-current/15 px-5 py-7 @xl:px-10 @xl:py-9">
      <h2 className="font-semibold" style={{ ...heading, fontSize: `${1.35 * size}rem` }}>Gallery</h2>
      <MediaGrid ids={content.gallery} url={mediaUrl} />
    </section>
  ) : null;

  return (
    <article className="@container min-w-0 break-words"
      style={{ backgroundColor: theme.surface, color: textOn(theme.surface), fontFamily: font.body, fontSize: `${size}rem` }}>
      {content.banner && <img src={mediaUrl(content.banner)} alt="" fetchPriority="high"
        className="aspect-[3/1] w-full object-cover @xl:aspect-[4/1]" style={{ objectPosition: `center ${theme.bannerPosition}` }} />}
      <header className={`flex flex-col gap-4 px-5 py-8 @xl:px-10 @xl:py-12 ${alignment[theme.alignment]}`}
        style={{ backgroundColor: theme.accent, color: textOn(theme.accent) }}>
        {content.logo
          ? <img src={mediaUrl(content.logo)} alt="" className="size-16 rounded-xl bg-white object-contain" />
          : <span aria-hidden="true" className="grid size-16 place-items-center rounded-xl border border-current/30 text-xl font-semibold">{initials}</span>}
        <div className="space-y-2">
          <h1 className="text-balance font-semibold leading-tight" style={{ ...heading, fontSize: `clamp(${1.75 * size}rem, 6cqi, ${3.25 * size}rem)` }}>{name}</h1>
          {verified && <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
            <BadgeCheck className="size-4 text-blue-700" aria-hidden /> Verified business
          </span>}
        </div>
        {content.introduction && <p className="max-w-[68ch] whitespace-pre-wrap leading-relaxed">{content.introduction}</p>}
        {(content.whatsapp || content.phone) && <div className={`flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold underline-offset-4 ${theme.alignment === "center" ? "justify-center" : ""}`}>
          {content.whatsapp && <a className="underline focus-visible:outline-current" href={`https://wa.me/${content.whatsapp.slice(1)}`}>Enquire on WhatsApp</a>}
          {content.phone && <a className="underline focus-visible:outline-current" href={`tel:${content.phone}`}>Call {content.phone}</a>}
        </div>}
      </header>
      {theme.galleryPosition === "before" && gallery}
      {content.blocks.map((block, index) => (
        <section key={index} className={`flex gap-5 border-t border-current/15 px-5 py-7 @xl:px-10 @xl:py-9 ${mediaLayouts[block.layout ?? "below"]}`}>
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="font-semibold" style={{ ...heading, fontSize: `${1.35 * size}rem` }}>{block.title}</h2>
            {block.type === "product" && block.price && <p className="font-medium">{block.price}</p>}
            {block.description && <p className="max-w-[68ch] whitespace-pre-wrap leading-relaxed">{block.description}</p>}
            {checkout && block.type === "product" && block.amountMinor !== undefined && <CheckoutButton {...checkout} index={index} amountMinor={block.amountMinor} />}
          </div>
          {Boolean(block.media?.length) && <div className="min-w-0 flex-1"><MediaGrid ids={block.media ?? []} url={mediaUrl} /></div>}
        </section>
      ))}
      {theme.galleryPosition === "after" && gallery}
    </article>
  );
});

export function PublicStorefront({ hostSlug }: { hostSlug?: string } = {}) {
  const routeSlug = useParams().slug;
  const slug = hostSlug ?? routeSlug ?? "";
  const query = useQuery({ queryKey: ["public-storefront", slug], queryFn: () => api.publicStorefront(slug, Boolean(hostSlug)), retry: false });
  return (
    <main className="mx-auto max-w-4xl sm:py-8">
      {query.isPending ? <PageSkeleton /> : query.data
        ? <StorefrontView content={query.data.content} verified={query.data.verified} mediaUrl={(id) => {
          const path = `/api/storefronts/${encodeURIComponent(slug)}/media/${id}`;
          return hostSlug ? path : apiUrl(path);
        }} checkout={query.data.checkoutEnabled ? {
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
