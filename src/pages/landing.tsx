import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/queries";
import { landingHero, landingQuestions, landingSteps } from "@/lib/landing-search";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, Check, Globe2, MapPin, Megaphone, Store } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { buttonClass } from "@/components/ui";

const signup = "/auth?mode=register&returnTo=%2Fapp%2Fbusinesses";

const journeyStops = [
  { Icon: Building2, position: "ml-[8%] -rotate-3 self-start border-line bg-paper text-forest", icon: "bg-sage text-forest" },
  { Icon: Store, position: "mr-[5%] rotate-3 self-end border-gold bg-[#f3e8c3] text-forest", icon: "bg-paper text-forest" },
  { Icon: Megaphone, position: "ml-[13%] -rotate-2 self-start border-forest bg-forest text-ivory", icon: "bg-ivory/15 text-gold" },
] as const;

function JourneyMarker() {
  return <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-gold bg-paper px-2 py-1 text-xs font-semibold text-forest">
    <MapPin className="size-3.5 text-leaf" aria-hidden /> You are here
  </span>;
}

function LaunchJourney() {
  const auth = useAuth();
  const account = auth.data?.auth;
  const progress = useQuery({
    queryKey: ["workspace-journey", account?.userId, account?.ownerId],
    queryFn: api.workspaceJourney,
    enabled: Boolean(account),
    retry: false,
  });
  const stage = progress.data?.stage ?? 0;
  const business = progress.data?.businessId;
  const [label, href] = !account ? ["Get started", signup]
    : stage === 1 && business ? ["Publish your storefront", `/app/businesses/${encodeURIComponent(business)}/storefront`]
    : stage === 2 && business ? ["Start a campaign", `/app/campaigns/new?business=${encodeURIComponent(business)}`]
    : stage === 3 ? ["Open your workspace", "/app/overview"] : ["Add your business", "/app/businesses"];

  return (
    <div id="how-it-works" aria-label="Your launch journey" className="mt-6 max-w-lg scroll-mt-4">
      {stage === 0 && <JourneyMarker />}
      <div className="relative isolate mt-1">
        <svg aria-hidden="true" viewBox="0 0 500 220" preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible">
          <path d="M22 0V42H156Q233 42 272 80T377 112C499 112 468 179 326 179H153"
            fill="none" stroke="#b9a36a" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 7" vectorEffect="non-scaling-stroke" />
          <circle cx="22" cy="42" r="5" fill="#d9c58d" stroke="#173d35" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path d="m460 151 8-8m-3 14 13-3m-19-14 2-9" fill="none" stroke="#b9a36a" strokeWidth="1.5"
            strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <circle r="4" fill="#173d35" opacity="0" className="motion-reduce:hidden">
            <animate attributeName="opacity" values="0;1;1;0" dur="1.65s" begin=".15s" />
            <animateMotion path="M22 0V42H156Q233 42 272 80T377 112C499 112 468 179 326 179H153" dur="1.65s" begin=".15s" />
          </circle>
        </svg>
        <ol role="list" className="flex list-none flex-col gap-3 py-3">
          {landingSteps.map(({ title }, index) => {
            const { Icon, position, icon } = journeyStops[index]!;
            return (
              <li key={title} className={`flex max-w-[87%] items-center gap-2.5 rounded-xl border px-3 py-2 shadow-soft sm:gap-3 sm:px-4 ${position}`}>
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${icon}`} aria-hidden="true">
                  <Icon className="size-4" />
                </span>
                <span className="text-sm font-semibold leading-tight sm:text-base">{title}</span>
                {stage === index + 1 && stage !== 3 && <span className="absolute -right-2 -top-5"><JourneyMarker /></span>}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="ml-[13%] flex flex-wrap items-center gap-3 border-l border-dashed border-gold pb-1 pl-3">
        {stage === 3 && <JourneyMarker />}
        <Link to={href} className={buttonClass({ size: "lg", className: "min-h-12" })}>
          {label} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

function ProductPreview() {
  return (
    <figure className="relative isolate mx-auto w-full max-w-lg" aria-labelledby="preview-caption">
      <div className="absolute inset-x-6 inset-y-4 -z-10 rounded-full bg-gold/25 blur-3xl" aria-hidden />
      <div className="overflow-hidden rounded-2xl border border-line bg-paper shadow-lift">
        <div className="flex items-center gap-2 border-b border-line px-5 py-3 text-sm font-semibold text-forest sm:px-6">
          <Store className="h-4 w-4" aria-hidden />
          Storefront preview
        </div>
        <div className="grid gap-5 bg-forest px-5 py-6 text-ivory sm:px-6 sm:py-8">
          <div>
            <p className="font-display text-3xl leading-tight">Maua Home</p>
            <p className="mt-2 text-sm leading-6 text-ivory/85">Handmade homeware from Nairobi.</p>
          </div>
          <p className="text-sm font-semibold">Enquiries on WhatsApp</p>
        </div>
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <p className="font-semibold text-forest">Woven table basket</p>
            <p className="mt-1 text-sm text-muted">Handwoven sisal · Available to order</p>
          </div>
          <p className="shrink-0 text-sm font-semibold text-forest">KES 1,800</p>
        </div>
        <div className="flex items-start gap-3 px-5 py-4 sm:px-6">
          <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-leaf" aria-hidden />
          <div>
            <p className="font-semibold text-forest">Promote this product</p>
            <p className="mt-1 text-sm text-muted">Run an ad that sends customers to this product.</p>
          </div>
        </div>
      </div>
      <figcaption id="preview-caption" className="mt-3 text-center text-xs text-muted">Example storefront</figcaption>
    </figure>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-ivory">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-paper focus:px-4 focus:py-3">Skip to content</a>
      <header className="border-b border-line bg-ivory">
        <div className="mx-auto flex min-h-[72px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" aria-label="Tulivu home" className="inline-flex min-h-11 shrink-0 items-center">
            <Wordmark />
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
            <a href="#how-it-works" className="inline-flex min-h-11 items-center hover:text-forest">Launch journey</a>
            <a href="#campaigns" className="inline-flex min-h-11 items-center hover:text-forest">Campaigns</a>
          </nav>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link to="/auth" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-forest hover:underline">Sign in</Link>
            <div className="hidden min-[360px]:block">
              <Link to={signup} className={buttonClass({ size: "md", className: "min-h-11 px-3 sm:px-4" })}>Create account</Link>
            </div>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-10 pt-7 sm:px-6 sm:pb-14 sm:pt-10 md:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:pb-16 lg:pt-12">
          <div className="min-w-0">
            <h1 className="max-w-[17ch] text-balance text-[clamp(2.25rem,5.2vw,4.25rem)] leading-[1.03] tracking-[-0.035em] text-forest">
              {landingHero.headline}{" "}
              <span className="tulivu-stress-free">
                <em>{landingHero.emphasis}</em><span aria-hidden="true" className="tulivu-hero-glitter"><i /><i /><i /></span>
              </span>.
            </h1>
            <p className="mt-4 max-w-[52ch] text-sm leading-6 text-muted sm:text-base sm:leading-7">
              {landingHero.description}
            </p>

            <LaunchJourney />


          </div>
          <ProductPreview />
        </section>

        <section id="campaigns" className="bg-forest text-ivory">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-20">
            <div>
              <h2 className="max-w-[16ch] text-balance text-4xl leading-tight tracking-tight text-ivory sm:text-5xl">You decide what to promote.</h2>
              <p className="mt-4 max-w-[48ch] text-base leading-7 text-ivory/85">
                Send customers to your storefront, an individual product or a page on your existing website.
              </p>
            </div>
            <ul className="space-y-4 self-center text-sm leading-6 text-ivory">
              <li className="flex items-start gap-3"><Globe2 className="mt-1 h-4 w-4 shrink-0 text-gold" aria-hidden /> Pick the page you want customers to visit.</li>
              <li className="flex items-start gap-3"><Megaphone className="mt-1 h-4 w-4 shrink-0 text-gold" aria-hidden /> Prepare campaign materials for Meta or Google.</li>
              <li className="flex items-start gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-gold" aria-hidden /> Review your budget, messaging and creative before approving.</li>
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="landing-questions">
          <h2 id="landing-questions" className="text-3xl text-forest sm:text-4xl">Frequently asked questions</h2>
          <dl className="mt-5 max-w-3xl divide-y divide-line border-y border-line">
            {landingQuestions.map(({ question, answer }) => (
              <div key={question} className="py-4">
                <dt className="font-semibold text-forest">{question}</dt>
                <dd className="mt-2 text-sm leading-6 text-muted">{answer}</dd>
              </div>
            ))}
          </dl>
          <a href="/launch-guide.html" className="mt-4 inline-block text-sm font-semibold text-forest underline underline-offset-4">Read the storefront and ads launch guide</a>
        </section>

        <section className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-4 py-12 sm:px-6 sm:py-16">
          <div>
            <h2 className="text-3xl tracking-tight text-forest sm:text-4xl">Start with your business.</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Create an account and follow the setup guide in your workspace.</p>
          </div>
          <Link to={signup} className={buttonClass({ size: "lg", className: "min-h-12" })}>
            Create your storefront <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </section>
      </main>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-6 sm:px-6">
          <Link to="/" aria-label="Tulivu home"><Wordmark /></Link>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 text-sm font-medium text-muted">
            <Link to="/privacy" className="inline-flex min-h-11 items-center hover:text-forest hover:underline">Privacy</Link>
            <Link to="/terms" className="inline-flex min-h-11 items-center hover:text-forest hover:underline">Terms</Link>
            <a href="mailto:hello@tulivu.app" className="inline-flex min-h-11 items-center hover:text-forest hover:underline">Contact</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
