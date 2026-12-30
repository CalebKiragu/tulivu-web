import type {
  ArtifactType,
  AuditItem,
  BusinessInput,
  BusinessSummary,
  CampaignBriefInput,
  CampaignDetail,
  CampaignSummary,
  AssetSummary,
  OverviewResponse,
} from "@tulivu/shared";

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown; requestId?: string };
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code = "request_error", details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function headersFor(init: RequestInit): Headers {
  const headers = new Headers(init.headers);
  if (!headers.has("accept")) headers.set("accept", "application/json");
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  return headers;
}

const amplifyHostedApi =
  typeof window !== "undefined" && window.location.hostname.endsWith(".amplifyapp.com")
    ? "https://api.tulivu.app"
    : "";
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? amplifyHostedApi).replace(/\/$/, "");

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

let redirectingToLogin = false;
function redirectExpiredSession(status: number, code?: string) {
  if (status !== 401 || code !== "unauthorized" || redirectingToLogin) return;
  const { pathname, search, hash } = window.location;
  if (pathname !== "/admin" && pathname !== "/app" && !pathname.startsWith("/app/")) return;
  redirectingToLogin = true;
  window.location.replace(`/auth?${new URLSearchParams({ returnTo: pathname + search + hash, reason: "session-expired" })}`);
}

async function request<T>(path: string, init: RequestInit = {}, baseUrl = API_BASE_URL): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    credentials: API_BASE_URL ? "include" : "same-origin",
    ...init,
    headers: headersFor(init),
  });

  if (!response.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      body = null;
    }
    if (init.credentials !== "omit") redirectExpiredSession(response.status, body?.error?.code);
    throw new ApiClientError(
      body?.error?.message ?? `Request failed with status ${response.status}.`,
      response.status,
      body?.error?.code ?? "request_error",
      body?.error?.details,
    );
  }

  if (response.status === 204) return undefined as T;
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) return (await response.text()) as T;
  return (await response.json()) as T;
}

function jsonRequest<T>(method: "POST" | "PATCH" | "PUT", path: string, body: unknown): Promise<T> {
  return request<T>(path, { method, body: JSON.stringify(body) });
}

/* -------------------------------------------------------------------------- */
/* Response types                                                             */
/* -------------------------------------------------------------------------- */

export interface PublicConfig {
  demoMode: boolean;
  adapterMode: "demo" | "live";
  authMode: "demo" | "required";
  googleAuthEnabled?: boolean;
  modelProvider: string;
  modelName: string;
  modelConfigured: boolean;
  imageProvider: string;
  researchProvider: string;
  taskModels: Record<string, string>;
  workflowMode: string;
  persistence: string;
  dataDir?: string;
}

export interface AuthContext {
  userId: string;
  organizationId: string;
  ownerId: string;
  role: "owner" | "admin" | "staff" | "viewer";
  tourPending?: boolean;
  user: { id: string; email: string; displayName: string; countryCode?: string | null };
  organization: { id: string; name: string; slug: string; timezone: string; ownerId: string };
}

export interface AuthResponse {
  auth: AuthContext;
  platformAdmin?: boolean;
}

export interface AuthLoginInput {
  email: string;
  password: string;
}

export interface AuthRegisterInput extends AuthLoginInput {
  countryCode?: string;
  displayName: string;
  organizationName: string;
  timezone?: string;
}

export interface CurrencyOption {
  code: string;
  label: string;
  symbol: string;
  locale: string;
}

export interface ChannelOption {
  id: string;
  label: string;
  description: string;
  short: string;
}

export interface ObjectiveOption {
  id: string;
  label: string;
  description: string;
}

export interface StageOption {
  name: string;
  label: string;
  short: string;
  description: string;
}

export interface CopyLimits {
  primaryTextMax: number;
  primaryTextRecommended: number;
  headlineMax: number;
  headlineRecommended: number;
  descriptionMax: number;
  descriptionRecommended: number;
}

export interface PlatformSpec {
  id: string;
  name: string;
  specVersion: string;
  effectiveDate: string;
  sourceUrl: string;
  limits: CopyLimits;
  requirements: {
    minHeadlines: number;
    maxHeadlines: number;
    minDescriptions: number;
    maxDescriptions: number;
    minPrimaryTexts: number;
    maxPrimaryTexts: number;
    requiresDestination: boolean;
  };
  notes: string[];
}

export type NotificationPolicy = { daily: boolean; important: boolean; critical: boolean; hour: number };
export type NotificationPreferences = Omit<NotificationPolicy, "hour"> & { updates?: boolean };
export interface AdminAnnouncement { id: string; subject: string; createdAt: string; deliveries: StatusCount[] }

type StatusCount = { status: string; total: number };
export interface AdminDashboard {
  asOf: string;
  users: number;
  signups24h: number;
  workspaces: number;
  metaAccounts: number;
  failures24h: number;
  funnel: { owners: number; businesses: number; campaigns: number; started: number; completed: number };
  trends: Array<{ day: string; signups: number; campaigns: number; workflowStarts: number; workflowCompletions: number }>;
  campaignCounts: StatusCount[];
  workflowCounts: StatusCount[];
  deliveries: StatusCount[];
  recentUsers: Array<{ id: string; email: string; displayName: string; createdAt: string }>;
  recentCampaigns: Array<{ id: string; name: string; status: string; updatedAt: string }>;
  recentRuns: Array<{ id: string; campaign: string; status: string; stage: string | null; startedAt: string }>;
  activity: Array<{ id: string; type: string; actor: string; createdAt: string }>;
}

export interface MetaConnectionStatus {
  configured: boolean;
  connected: boolean;
  canManage: boolean;
  reconnectRequired?: boolean;
  accountId?: string | null;
  expiresAt?: string | null;
  dataAccessExpiresAt?: string | null;
}

export interface MetaAdAccount {
  id: string;
  name: string;
  currency: string;
  timezone_name: string;
  account_status: number;
}

export interface MetaMetrics {
  account: MetaAdAccount;
  rows: Array<{
    date_start: string;
    date_stop: string;
    spend: string;
    impressions: string;
    inline_link_clicks?: string;
    actions?: Array<{ action_type: string; value: string }>;
  }>;
}

export interface ConfigResponse {
  config: PublicConfig;
  currencies: CurrencyOption[];
  channels: ChannelOption[];
  objectives: ObjectiveOption[];
  stages: StageOption[];
  platformSpecs: Record<string, PlatformSpec>;
}

export interface BusinessListResponse {
  businesses: BusinessSummary[];
}

export interface BusinessResponse {
  business: (BusinessInput & { id: string }) | null;
}

export interface CampaignListResponse {
  campaigns: CampaignSummary[];
}

export interface CampaignDetailResponse {
  campaign: CampaignDetail;
  qualityStale: boolean;
}

export interface ActivityResponse {
  activity: AuditItem[];
}

export interface AssetsResponse {
  assets: AssetSummary[];
}

export interface OverviewApiResponse extends OverviewResponse {
  provider: PublicConfig;
}

export interface SettingsResponse {
  workspace: { name: string; createdAt: string };
  preferences: Record<string, unknown>;
  provider: PublicConfig;
  platformSpecs: Record<string, PlatformSpec>;
}

export interface PlatformCapability {
  id: string;
  label: string;
  mode: "demo" | "live";
  supportsDraftCreation: boolean;
  supportsPublishing: boolean;
  createsPausedResources: boolean;
  supportsBudgetChange: boolean;
  warnings: string[];
}

export interface PlatformsResponse {
  mode: string;
  capabilities: PlatformCapability[];
}

export interface RunResponse {
  runId: string;
  status: string;
  scope?: string;
}

export interface ApprovalResponse {
  approval: {
    id: string;
    campaignVersion: number;
    status: string;
    approvedAt: string;
    operationHash: string;
  };
  campaignVersion: number;
  campaign: CampaignDetail;
}

export interface ExecutionResponse {
  execution: {
    status: "published_demo" | "already_executed" | "partial_failure";
    campaignVersion: number;
    results: Array<{
      platform: string;
      externalCampaignId: string;
      status: "PAUSED" | "ACTIVE";
      simulated: boolean;
      publishedAt: string;
      warnings: string[];
      responseSummary: Record<string, unknown>;
    }>;
    failures: Array<{ platform: string; message: string; externalCampaignId: string | null }>;
    simulated: true;
    message: string;
  };
  campaign: CampaignDetail;
}

export interface ArtifactPatchResponse {
  artifact: { id: string; version: number; content: unknown };
  campaignVersion: number;
  qualityStale: boolean;
}

/* -------------------------------------------------------------------------- */
/* API surface                                                                */
/* -------------------------------------------------------------------------- */

export type StorefrontTheme = {
  accent: string;
  surface: string;
  font: "classic" | "sans" | "serif";
  scale: "compact" | "standard" | "large";
  alignment: "start" | "center" | "end";
  galleryPosition: "before" | "after";
  bannerPosition: "top" | "center" | "bottom";
};

type StorefrontSection = { title: string; description: string; media?: string[]; layout?: "below" | "above" | "side" };
export type StorefrontContent = {
  gallery?: string[];
  logo?: string;
  banner?: string;
  keywords?: string[];
  theme?: StorefrontTheme;
  name: string;
  introduction: string;
  phone: string;
  whatsapp: string;
  blocks: (StorefrontSection & ({ type: "about" | "location" } | { type: "product"; price: string; amountMinor?: number }))[];
};

export type StorefrontDraft = {
  search?: { draft: StorefrontSearch | null; published: StorefrontSearch | null };
  verified?: boolean;
  slug: string | null;
  hostnameSlug: string | null;
  revision: number;
  publishedAt: string | null;
  draft: StorefrontContent;
};

export type StorefrontSearch = { keywords: string[]; source: "automatic" | "custom" };

export type MerchantVerificationInput = {
  businessType: "sole_proprietor" | "company";
  legalName: string;
  registrationNumber: string;
  taxNumber: string;
  registeredAddress: string;
  representativeName: string;
  documents: { identity: string; registration: string; directors?: string };
  authorized: true;
};

export type MerchantVerificationRow = {
  id: string;
  legalName: string;
  businessType: MerchantVerificationInput["businessType"];
  status: string;
  submittedAt: string;
};

export type StorefrontPublicationRequest = { businessId: string; revision: number };

export const api = {
  workspaceJourney: () => request<{ stage: 0 | 1 | 2 | 3; businessId: string | null }>("/api/workspace/journey", { cache: "no-store" }),
  workspaceBilling: (country: string) => request<{
    offer: { currency: string; localAmount: number; rateAsOf: string; rateSource?: "exchange-rate-api" } | null;
    checkoutAvailable: boolean;
    liveSmokeAvailable?: boolean;
    testBasicExpiresAt?: string | null;
    subscription: { amountMinor: number; status: string; canManage: boolean } | null;
    payments: { reference: string; amountMinor: number; currency: string; status: string }[];
  }>(`/api/billing?${new URLSearchParams({ country })}`),
  startLivePaymentSmoke: (publication?: StorefrontPublicationRequest) =>
    jsonRequest<{ checkoutUrl: string }>("POST", "/api/billing/live-smoke", { publication }),
  paidStorefrontPublication: (reference: string) => request<{
    businessId: string; status: "waiting" | "published" | "draft_changed"; paymentStatus: string;
  }>(`/api/billing/storefront-publication/${encodeURIComponent(reference)}`),
  managementInvoices: () => request<{
    checkoutAvailable: boolean;
    invoices: { reference: string; month: string; spendCents: number; feeCents: number; status: string | null }[];
  }>("/api/billing/management-invoices"),
  payManagementInvoice: (reference: string) =>
    jsonRequest<{ checkoutUrl: string }>("POST", `/api/billing/management-invoices/${encodeURIComponent(reference)}/checkout`, {}),
  manageWorkspaceSubscription: () => jsonRequest<{ url: string }>("POST", "/api/billing/manage", {}),
  quoteWorkspaceCheckout: (country: string) => jsonRequest<{
    reference: string; expiresAt: string; amountMinor: number; chargeCurrency: "USD"; currency: string; localAmount: number; rateAsOf: string; rateSource?: "exchange-rate-api";
  }>("POST", "/api/billing/quote", { country }),
  startWorkspaceCheckout: (reference: string, publication?: StorefrontPublicationRequest) =>
    jsonRequest<{ checkoutUrl: string }>("POST", "/api/billing/checkout", { reference, publication }),
  changeGoogleDelivery: (campaignId: string, action: "activate" | "pause") =>
    jsonRequest<{ status: "ACTIVE" | "PAUSED" }>("POST", `/api/campaigns/${encodeURIComponent(campaignId)}/google-delivery`,
      action === "activate" ? { action, confirmed: true } : { action }),
  googleAdsAccount: () => request<{ configured: boolean; connected: boolean; customerId: string | null }>("/api/platforms/google-ads"),
  googleAdsMetrics: () => request<{
    customerId: string; currency: string | null; asOf: string;
    rows: { day: string; impressions: number; clicks: number; costMicros: number; conversions: number }[];
  }>("/api/platforms/google-ads/metrics"),
  googleAdsCustomers: () => request<{ customers: string[] }>("/api/platforms/google-ads/customers"),
  googleAdsSelect: (customerId: string) => jsonRequest("PUT", "/api/platforms/google-ads/customer", { customerId }),
  googleAdsDisconnect: () => jsonRequest("POST", "/api/platforms/google-ads/disconnect", {}),
  googleAdsExecution: (campaignId: string) => request<{
    enabled: boolean; deliveryEnabled: boolean; operation?: { status: string; result: { campaign?: string; status?: "PAUSED" | "ACTIVE" | "UNKNOWN" } };
  }>(`/api/campaigns/${encodeURIComponent(campaignId)}/google-execution`),
  createPausedGoogleCampaign: (campaignId: string, body: {
    version: number; keywords: string[]; headlines: string[]; descriptions: string[];
    maxCpcMicros: number; reviewed: true;
  }) => jsonRequest("POST", `/api/campaigns/${encodeURIComponent(campaignId)}/google-execution`, body),
  metaExecution: (campaignId: string) => request<{
    enabled: boolean; deliveryEnabled: boolean; operation?: { status: string; result: { resources?: Record<string, string>; pending?: string | null; delivery?: "ACTIVE" | "PAUSED" | "UNKNOWN"; accountId?: string | null } };
  }>(`/api/campaigns/${encodeURIComponent(campaignId)}/meta-execution`),
  createPausedMetaCampaign: (campaignId: string, data: { version: number; pixelId: string; creativeIds: string[]; reviewedAssets: true }) =>
    jsonRequest("POST", `/api/campaigns/${encodeURIComponent(campaignId)}/meta-execution`, data),
  changeMetaDelivery: (campaignId: string, action: "activate" | "pause") =>
    jsonRequest<{ status: "ACTIVE" | "PAUSED" }>("POST", `/api/campaigns/${encodeURIComponent(campaignId)}/meta-delivery`,
      action === "activate" ? { action, confirmed: true } : { action }),
  merchantVerification: (businessId: string) =>
    request<{ enabled: boolean; status?: string; note?: string }>(`/api/businesses/${encodeURIComponent(businessId)}/verification`),
  submitMerchantVerification: (businessId: string, body: MerchantVerificationInput) =>
    jsonRequest<{ status: string }>("POST", `/api/businesses/${encodeURIComponent(businessId)}/verification`, body),
  adminMerchantVerifications: () => request<{ rows: MerchantVerificationRow[] }>("/api/admin/merchant-verifications"),
  adminMerchantVerification: (id: string) => request<{
    details: Omit<MerchantVerificationInput, "documents">; documents: string[];
  }>(`/api/admin/merchant-verifications/${encodeURIComponent(id)}`),
  reviewMerchantVerification: (id: string, decision: { decision: "approved"; subaccount: string } |
    { decision: "changes_requested" | "suspended"; note: string }) =>
    jsonRequest<{ status: string }>("POST", `/api/admin/merchant-verifications/${encodeURIComponent(id)}`, decision),
  storefrontCheckout: (slug: string, payload: { email: string; productIndex: number; publishedAt: string; reference: string }, sameOrigin = false) =>
    request<{ checkoutUrl: string }>(`/api/storefronts/${encodeURIComponent(slug)}/checkout`, {
      method: "POST", credentials: "omit", body: JSON.stringify(payload),
    }, sameOrigin ? "" : undefined),
  storefrontPayment: (reference: string) =>
    request<{ status: string }>(`/api/payments/${encodeURIComponent(reference)}`, { credentials: "omit" }),
  dismissProductTour: () => jsonRequest<void>("POST", "/api/auth/product-tour/dismiss", {}),
  config: () => request<ConfigResponse>("/api/config"),
  authMe: () => request<AuthResponse>("/api/auth/me", { cache: "no-store" }),
  authLogin: (input: AuthLoginInput) => jsonRequest<AuthResponse>("POST", "/api/auth/login", input),
  authRegister: (input: AuthRegisterInput) => jsonRequest<AuthResponse>("POST", "/api/auth/register", input),
  authLogout: () => request<{ ok: boolean }>("/api/auth/logout", {
    method: "POST", body: "{}", signal: AbortSignal.timeout(10_000),
  }),
  overview: () => request<OverviewApiResponse>("/api/overview"),

  businessWebsite: (id: string) =>
    request<{ website: BusinessWebsite | null }>(`/api/businesses/${encodeURIComponent(id)}/website`),
  connectBusinessWebsite: (id: string, url: string) =>
    jsonRequest<{ website: BusinessWebsite }>("PUT", `/api/businesses/${encodeURIComponent(id)}/website`, { url }),
  verifyBusinessWebsite: (id: string) =>
    jsonRequest<{ website: BusinessWebsite }>("POST", `/api/businesses/${encodeURIComponent(id)}/website/verify`, {}),
  disconnectBusinessWebsite: (id: string) =>
    request<void>(`/api/businesses/${encodeURIComponent(id)}/website`, { method: "DELETE" }),
  storefront: (businessId: string) => request<StorefrontDraft>(`/api/businesses/${encodeURIComponent(businessId)}/storefront`),
  storefrontEditor: (slug: string) => request<{ businessId: string }>(`/api/storefront-editor/${encodeURIComponent(slug)}`),
  uploadStorefrontMedia: (businessId: string, file: File) => request<{ id: string }>(
    `/api/businesses/${encodeURIComponent(businessId)}/storefront/media`,
    { method: "POST", body: file, headers: { "Content-Type": file.type } },
  ),
  saveStorefront: (businessId: string, revision: number, draft: StorefrontContent, publish = false) =>
    jsonRequest<StorefrontDraft>("PUT", `/api/businesses/${encodeURIComponent(businessId)}/storefront`, { revision, draft, publish }),
  setStorefrontPublication: (businessId: string, revision: number, publish: boolean) =>
    jsonRequest<StorefrontDraft>("POST", `/api/businesses/${encodeURIComponent(businessId)}/storefront/publication`, { revision, publish }),
  claimStorefrontHostname: (businessId: string, revision: number, hostname: string) =>
    jsonRequest<StorefrontDraft>("POST", `/api/businesses/${encodeURIComponent(businessId)}/storefront/hostname`, { revision, hostname }),
  publicStorefront: (slug: string, sameOrigin = false) =>
    request<{ content: StorefrontContent; publishedAt: string; hostnameSlug: string | null; checkoutEnabled: boolean; verified: boolean }>(
      `/api/storefronts/${encodeURIComponent(slug)}`, { credentials: "omit" }, sameOrigin ? "" : undefined),
  businesses: () => request<BusinessListResponse>("/api/businesses"),
  business: (businessId: string) => request<BusinessResponse>(`/api/businesses/${businessId}`),
  createBusiness: (input: BusinessInput) => jsonRequest<BusinessResponse>("POST", "/api/businesses", input),
  updateBusiness: (businessId: string, input: Partial<BusinessInput>) =>
    jsonRequest<BusinessResponse>("PATCH", `/api/businesses/${businessId}`, input),

  campaigns: () => request<CampaignListResponse>("/api/campaigns"),
  campaign: (campaignId: string) =>
    request<CampaignDetailResponse>(`/api/campaigns/${campaignId}`),
  createCampaign: (input: { businessId: string; brief: CampaignBriefInput }) =>
    jsonRequest<CampaignDetailResponse>("POST", "/api/campaigns", input),
  updateCampaign: (campaignId: string, brief: CampaignBriefInput) =>
    jsonRequest<CampaignDetailResponse>("PATCH", `/api/campaigns/${campaignId}`, { brief }),

  startRun: (campaignId: string) => jsonRequest<RunResponse>("POST", `/api/campaigns/${campaignId}/runs`, {}),
  cancelRun: (campaignId: string, runId: string) =>
    jsonRequest<{ status: string }>("POST", `/api/campaigns/${campaignId}/runs/${runId}/cancel`, {}),
  resumeRun: (campaignId: string, runId: string) =>
    jsonRequest<RunResponse>("POST", `/api/campaigns/${campaignId}/runs/${runId}/resume`, {}),
  revalidateQuality: (campaignId: string) =>
    jsonRequest<RunResponse>("POST", `/api/campaigns/${campaignId}/quality/revalidate`, {}),

  patchArtifact: (campaignId: string, type: ArtifactType, content: unknown, note?: string) =>
    jsonRequest<ArtifactPatchResponse>("PATCH", `/api/campaigns/${campaignId}/artifacts/${type}`, {
      content,
      ...(note ? { note } : {}),
    }),

  approve: (campaignId: string, input: { campaignVersion: number; acknowledgeWarnings: boolean; note?: string }) =>
    jsonRequest<ApprovalResponse>("POST", `/api/campaigns/${campaignId}/approve`, input),
  execute: (campaignId: string, campaignVersion: number) =>
    jsonRequest<ExecutionResponse>("POST", `/api/campaigns/${campaignId}/execute`, {
      campaignVersion,
      mode: "demo",
    }),

  activity: (options: { limit?: number; campaignId?: string } = {}) => {
    const params = new URLSearchParams();
    if (options.limit) params.set("limit", String(options.limit));
    if (options.campaignId) params.set("campaignId", options.campaignId);
    const query = params.toString();
    return request<ActivityResponse>(`/api/activity${query ? `?${query}` : ""}`);
  },
  assets: (campaignId?: string) =>
    request<AssetsResponse>(`/api/assets${campaignId ? `?campaignId=${encodeURIComponent(campaignId)}` : ""}`),

  settings: () => request<SettingsResponse>("/api/settings"),
  updateSettings: (input: { workspaceLabel?: string; defaultCurrency?: string }) =>
    jsonRequest<{ preferences: Record<string, unknown> }>("PATCH", "/api/settings", input),
  resetDemo: () => jsonRequest<{ ok: boolean; message: string }>("POST", "/api/demo/reset", { confirmation: "reset demo workspace" }),

  adminAnnouncements: () => request<{ eligible: number; recent: AdminAnnouncement[]; deliveryConfigured: boolean }>("/api/admin/announcements"),
  queueAdminAnnouncement: (value: { id: string; subject: string; body: string }) =>
    jsonRequest<{ id: string }>("POST", "/api/admin/announcements", value),
  adminDashboard: () => request<AdminDashboard>("/api/admin/dashboard"),
  adminNotifications: () => request<{ policy: NotificationPolicy; deliveryConfigured: boolean }>("/api/admin/notifications"),
  saveAdminNotifications: (value: NotificationPolicy) => jsonRequest<NotificationPolicy>("PUT", "/api/admin/notifications", value),
  notificationPreferences: () => request<NotificationPreferences & { emailVerified: boolean }>("/api/notifications/preferences"),
  saveNotificationPreferences: (value: NotificationPreferences) => jsonRequest<NotificationPreferences>("PUT", "/api/notifications/preferences", value),
  metaConnection: () => request<MetaConnectionStatus>("/api/platforms/meta"),
  metaAccounts: () => request<{ accounts: MetaAdAccount[] }>("/api/platforms/meta/accounts"),
  metaSelectAccount: (accountId: string) => jsonRequest<{ accountId: string }>("PUT", "/api/platforms/meta/account", { accountId }),
  metaMetrics: () => request<MetaMetrics>("/api/platforms/meta/metrics"),
  metaDisconnect: () => jsonRequest<{ ok: boolean }>("POST", "/api/platforms/meta/disconnect", {}),
  platforms: () => request<PlatformsResponse>("/api/platforms"),

  opsCustomers: (businessId?: string) =>
    request<{ customers: OpsCustomer[] }>(`/api/operations/customers${businessId ? `?businessId=${businessId}` : ""}`),
  opsCreateCustomer: (input: OpsCustomerInput) =>
    jsonRequest<{ customer: OpsCustomer }>("POST", "/api/operations/customers", input),
  opsServices: (businessId?: string) =>
    request<{ services: OpsService[] }>(`/api/operations/services${businessId ? `?businessId=${businessId}` : ""}`),
  opsCreateService: (input: OpsServiceInput) =>
    jsonRequest<{ service: OpsService }>("POST", "/api/operations/services", input),
  opsStaff: (businessId?: string) =>
    request<{ staff: OpsStaff[] }>(`/api/operations/staff${businessId ? `?businessId=${businessId}` : ""}`),
  opsCreateStaff: (input: OpsStaffInput) =>
    jsonRequest<{ staff: OpsStaff }>("POST", "/api/operations/staff", input),
  opsBookings: (params: Record<string, string> = {}) => {
    const q = new URLSearchParams(params).toString();
    return request<{ bookings: OpsBooking[] }>(`/api/operations/bookings${q ? `?${q}` : ""}`);
  },
  opsCreateBooking: (input: OpsBookingInput) =>
    jsonRequest<{ booking: OpsBooking; replayed: boolean }>("POST", "/api/operations/bookings", input),
  opsCancelBooking: (bookingId: string, reason?: string) =>
    jsonRequest<{ booking: OpsBooking }>("POST", `/api/operations/bookings/${bookingId}/cancel`, { reason }),
  opsCalendar: (date?: string, businessId?: string) => {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (businessId) params.set("businessId", businessId);
    const q = params.toString();
    return request<{ date: string; items: OpsCalendarItem[] }>(`/api/operations/calendar${q ? `?${q}` : ""}`);
  },
  opsHours: (businessId?: string) =>
    request<{ hours: OpsHours[] }>(`/api/operations/hours${businessId ? `?businessId=${businessId}` : ""}`),
  opsSaveHours: (input: OpsHoursInput) => jsonRequest<{ hours: OpsHours[] }>("PUT", "/api/operations/hours", input),
};

export interface OpsCustomer {
  id: string;
  businessId: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  isDemo: number;
}

export interface OpsCustomerInput {
  name: string;
  email?: string;
  phone?: string;
  notes?: string;
  businessId?: string;
}

export interface OpsService {
  id: string;
  businessId: string | null;
  name: string;
  category: string;
  slug: string;
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  priceCents: number;
  currency: string;
  isActive: number;
}

export interface OpsServiceInput {
  name: string;
  description?: string;
  shortDescription?: string;
  durationMinutes: number;
  bufferBeforeMinutes?: number;
  bufferAfterMinutes?: number;
  priceCents: number;
  currency?: string;
  category?: string;
  businessId?: string;
  isActive?: number;
  sortOrder?: number;
}

export interface OpsStaff {
  id: string;
  businessId: string | null;
  name: string;
  title: string;
  email: string | null;
  phone: string | null;
  isActive: number;
}

export interface OpsStaffInput {
  name: string;
  title?: string;
  email?: string;
  phone?: string;
  businessId?: string;
  serviceIds?: string[];
}

export interface OpsBooking {
  id: string;
  businessId: string | null;
  reference: string;
  customerId: string;
  staffId: string;
  serviceId: string;
  startsAt: string;
  endsAt: string;
  status: string;
  priceCents: number;
  currency: string;
  isDemo: number;
}

export interface OpsBookingInput {
  customerId: string;
  staffId: string;
  serviceId: string;
  startsAt: string;
  businessId?: string;
  source?: "manual" | "storefront" | "admin";
  customerNote?: string;
  internalNote?: string;
  idempotencyKey?: string;
  status?: "pending" | "confirmed";
}

export interface OpsCalendarItem {
  booking: OpsBooking;
  customer: OpsCustomer;
  service: OpsService;
  staff: OpsStaff;
}

export interface OpsHours {
  id: string;
  businessId: string | null;
  weekday: number;
  opensAt: string;
  closesAt: string;
  isClosed: number;
}

export interface OpsHoursInput {
  businessId: string;
  hours: Array<{ weekday: number; opensAt: string; closesAt: string; isClosed?: boolean }>;
}

export async function downloadCampaignExport(
  campaignId: string,
  format: "markdown" | "json",
  filenameHint: string,
): Promise<void> {
  const response = await fetch(apiUrl(`/api/campaigns/${campaignId}/export?format=${format}`), {
    credentials: API_BASE_URL ? "include" : "same-origin",
  });
  if (!response.ok) {
    let message = "The campaign export could not be generated.";
    try {
      const body = (await response.json()) as ApiErrorBody;
      redirectExpiredSession(response.status, body.error.code);
      message = body.error.message;
    } catch {
      // Keep the fallback message.
    }
    throw new ApiClientError(message, response.status, "export_failed");
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = filenameHint.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
  link.href = url;
  link.download = `${safeName || "campaign"}.${format === "json" ? "json" : "md"}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}


export interface BusinessWebsite {
  url: string;
  hostname: string;
  verifiedAt: string | null;
  record: { name: string; value: string };
}
