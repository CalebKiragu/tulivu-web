import { landingQuestions } from "@/lib/landing-search";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Globe2, Megaphone, Store } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { buttonClass } from "@/components/ui";

const signup = "/auth?mode=register&returnTo=%2Fapp%2Fbusinesses";

const steps = [
  {
    title: "Add your business",
    description: "Tell Tulivu what you sell, who you serve and where customers can reach you.",
  },
  {
    title: "Publish a storefront",
    description: "Give people one link to see your products or services and get in touch.",
  },
  {
    title: "Prepare your first campaign",
    description: "Choose what to promote and set a budget. Tulivu prepares the strategy, copy and creative for you to review.",
  },
];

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
            <p className="mt-1 text-sm text-muted">Prepare an ad that sends customers to your storefront.</p>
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
            <a href="#how-it-works" className="inline-flex min-h-11 items-center hover:text-forest">How it works</a>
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
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:py-24">
          <div>
            <h1 className="max-w-[16ch] text-balance text-[clamp(2.55rem,5.4vw,4.45rem)] leading-[1.02] tracking-[-0.035em] text-forest">
              Run your business online{" "}
              <span className="tulivu-stress-free">
                <em>stress-free</em><span aria-hidden="true" className="tulivu-hero-glitter"><i /><i /><i /></span>
              </span>.
            </h1>
            <p className="mt-5 max-w-[47ch] text-base leading-7 text-muted sm:text-lg sm:leading-8">
              Publish a storefront customers can visit, then prepare Meta and Google ad campaigns to bring them there.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link to={signup} className={buttonClass({ size: "lg", className: "min-h-12" })}>
                Create your storefront <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <a href="#how-it-works" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest underline underline-offset-4">See how it works</a>
            </div>
            <p className="mt-4 text-sm text-muted">Start with your business details. You can add a campaign later.</p>
          </div>
          <ProductPreview />
        </section>

        <section id="how-it-works" className="border-y border-line bg-paper">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:py-20">
            <h2 className="max-w-[14ch] text-balance text-4xl leading-tight tracking-tight text-forest sm:text-5xl">
              From business profile to first campaign.
            </h2>
            <ol className="divide-y divide-line border-y border-line">
              {steps.map((step, index) => (
                <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-3 py-5 sm:grid-cols-[2.5rem_1fr]">
                  <span aria-hidden className="font-display text-xl text-leaf">{index + 1}.</span>
                  <div>
                    <h3 className="text-lg font-semibold text-forest">{step.title}</h3>
                    <p className="mt-1 max-w-[54ch] text-sm leading-6 text-muted">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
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
