const domain = (import.meta.env.VITE_STOREFRONT_DOMAIN ?? "").trim().toLowerCase();
const enabled = /^(?:dev\.)?tulivu\.app$/.test(domain);
const reserved = new Set(["admin", "api", "app", "auth", "dev", "dev-api", "mail", "status", "www"]);

export function storefrontSubdomain() {
  if (!enabled) return null;
  const suffix = `.${domain}`;
  const hostname = window.location.hostname.toLowerCase();
  if (!hostname.endsWith(suffix)) return null;
  const label = hostname.slice(0, -suffix.length);
  return /^[a-z][a-z0-9-]{2,31}$/.test(label) && !reserved.has(label) ? label : null;
}

export function storefrontUrl(slug: string, hostnameSlug?: string | null) {
  return storefrontSubdomainUrl(hostnameSlug) ?? `/shop/${encodeURIComponent(hostnameSlug || slug)}`;
}

export function storefrontSubdomainUrl(hostnameSlug?: string | null) {
  return enabled && hostnameSlug ? `https://${hostnameSlug}.${domain}/` : null;
}

export function storefrontDomain() {
  return enabled ? domain : null;
}
