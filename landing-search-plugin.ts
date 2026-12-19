import type { Plugin } from "vite";
import { landingQuestions, landingSearch } from "./src/lib/landing-search";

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
    '<meta name="twitter:card" content="summary">',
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
    <h1>Run your business online stress-free</h1><p>${escape(landingSearch.description)}</p>
    <p><a href="/auth?mode=register">Create your storefront</a></p>
    <section><h2>Frequently asked questions</h2>
      ${landingQuestions.map(({ question, answer }) => `<h3>${escape(question)}</h3><p>${escape(answer)}</p>`).join("")}
    </section>
  </main>`;
  return {
    name: "tulivu-landing-search",
    transformIndexHtml(html) {
      return html.replace("<!-- landing-search-head -->", `<!-- search-head-start -->${metadata}<!-- search-head-end -->`)
        .replace("<!-- landing-content -->", () => fallback);
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: indexable
        ? "User-agent: *\nDisallow: /api/\nDisallow: /app/\nDisallow: /auth\nDisallow: /admin\nSitemap: https://tulivu.app/sitemap.xml\n"
        : "User-agent: *\nDisallow: /\n" });
      if (indexable) this.emitFile({ type: "asset", fileName: "sitemap.xml",
        source: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://tulivu.app/</loc></url></urlset>\n' });
    },
  };
}
