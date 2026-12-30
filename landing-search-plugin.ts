import type { Plugin } from "vite";
import { landingHero, landingQuestions, landingSearch, landingSteps } from "./src/lib/landing-search";

const publicCrawlerRules = "Disallow: /api/\nDisallow: /app/\nDisallow: /auth\nDisallow: /admin\n";

const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function landingSearchPlugin(indexable: boolean): Plugin {
  const metadata = [
    `<title>${escape(landingSearch.title)}</title>`,
    `<meta name="description" content="${escape(landingSearch.description)}">`,
    indexable
      ? `<link rel="canonical" href="${landingSearch.url}"><meta name="robots" content="index,follow,max-image-preview:large">`
      : '<meta name="robots" content="noindex,nofollow">',
    ...Object.entries({ type: "website", site_name: "Tulivu", title: landingSearch.title, description: landingSearch.description, url: landingSearch.url, image: landingSearch.image })
      .map(([key, value]) => `<meta property="og:${key}" content="${escape(value)}">`),
    `<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${escape(landingSearch.title)}"><meta name="twitter:description" content="${escape(landingSearch.description)}"><meta name="twitter:image" content="${escape(landingSearch.image)}">`,
    `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "Organization", "@id": landingSearch.url + "#organization", name: "Tulivu", url: landingSearch.url, logo: landingSearch.image },
        { "@type": "WebSite", "@id": landingSearch.url + "#website", name: "Tulivu", url: landingSearch.url, publisher: { "@id": landingSearch.url + "#organization" } },
        { "@type": "WebApplication", name: "Tulivu", url: landingSearch.url, description: landingSearch.description,
          applicationCategory: "BusinessApplication", operatingSystem: "Web", featureList: ["Online storefront builder", "Meta and Google Ads management", "Campaign reporting"] },
      ],
    }).replaceAll("<", "\\u003c")}</script>`,
  ].join("\n");
  const fallback = `<main class="mx-auto max-w-4xl px-6 py-12">
    <h1>${escape(landingHero.headline)} <em>${escape(landingHero.emphasis)}</em>.</h1><p>${escape(landingHero.description)}</p>
    <section aria-label="Your launch journey">
      <ol>${landingSteps.map(({ title, description }) => `<li><strong>${escape(title)}</strong> ${escape(description)}</li>`).join("")}</ol>
    </section>
    <p><a href="/auth?mode=register&amp;returnTo=%2Fapp%2Fbusinesses">Get started</a></p>
    <p><a href="/launch-guide.html">Read the storefront and ads launch guide</a></p>
    <section><h2>Frequently asked questions</h2>
      ${landingQuestions.map(({ question, answer }) => `<h3>${escape(question)}</h3><p>${escape(answer)}</p>`).join("")}
    </section>
  </main>`;
  const guideUrl = new URL("launch-guide.html", landingSearch.url).href;
  const guideTitle = "Launch an online storefront and your first ads | Tulivu";
  const guideSummary = "A practical guide for shops publishing a storefront and planning their first Meta or Google ad campaign.";
  const guide = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${guideTitle}</title>${indexable ? "" : '<meta name="robots" content="noindex,nofollow">'}<meta name="description" content="${guideSummary}"><link rel="canonical" href="${guideUrl}">
    <meta property="og:title" content="${guideTitle}"><meta property="og:description" content="${guideSummary}"><meta property="og:url" content="${guideUrl}"><meta property="og:type" content="article"><meta property="og:image" content="${escape(landingSearch.image)}">
    <style>body{margin:0;background:#f5f1e7;color:#173d35;font:1rem/1.65 system-ui}main,nav{max-width:44rem;margin:auto;padding:1rem}h1,h2{font-family:Georgia,serif;line-height:1.2}a{color:inherit}</style>
    <nav><a href="/">Tulivu home</a></nav><main><h1>Launch your storefront and first ads</h1><p>${guideSummary}</p>
    <h2>What should I prepare before advertising?</h2><p>Start with one product or service you can fulfil reliably. Use clear photos, a price or enquiry option, and delivery details customers can check before they buy.</p>
    <h2>How do I get started with Tulivu?</h2><ol>${landingSteps.map(({ title, description }) => `<li><strong>${escape(title)}</strong> ${escape(description)}</li>`).join("")}</ol>
    <h2>What should I measure in my first campaign?</h2><p>Choose one outcome before spending. Track completed orders or qualified enquiries alongside spend. Divide spend by those outcomes to understand what each conversion costs before deciding to increase your budget.</p>
    <h2>Do I need an existing website?</h2><p>${escape(landingQuestions[1]!.answer)}</p>
    <p><a href="/auth?mode=register&amp;returnTo=%2Fapp%2Fbusinesses">Create your Tulivu account</a></p></main></html>`;
  return {
    name: "tulivu-landing-search",
    transformIndexHtml(html) {
      return html.replace("<!-- landing-search-head -->", `<!-- search-head-start -->${metadata}<!-- search-head-end -->`)
        .replace("<!-- landing-content -->", () => fallback);
    },
    configureServer(server) {
      server.middlewares.use("/launch-guide.html", (_request, response) => {
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(guide);
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: indexable
        ? `User-agent: *\n${publicCrawlerRules}\nUser-agent: OAI-SearchBot\n${publicCrawlerRules}\nSitemap: https://tulivu.app/sitemap.xml\n`
        : "User-agent: *\nDisallow: /\n" });
      this.emitFile({ type: "asset", fileName: "launch-guide.html", source: guide });
      if (indexable) this.emitFile({ type: "asset", fileName: "sitemap.xml",
        source: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://tulivu.app/</loc></url><url><loc>https://tulivu.app/launch-guide.html</loc></url></urlset>\n' });
    },
  };
}
