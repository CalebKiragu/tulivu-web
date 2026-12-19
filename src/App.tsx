import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AppShell, ScrollToTop } from "@/components/app-shell";
import { Button, PageSkeleton } from "@/components/ui";
import { PrivacyPage, TermsPage } from "@/pages/legal";
import { api, ApiClientError } from "@/lib/api";
import { storefrontSubdomain } from "@/lib/storefront-host";
import { useAuth } from "@/lib/queries";

const MerchantVerification = lazy(() => import("@/pages/merchant-verification").then((module) => ({ default: module.MerchantVerificationPage })));
const PaymentReturn = lazy(() => import("@/pages/storefront").then((module) => ({ default: module.PaymentReturn })));
const StorefrontEditor = lazy(() => import("@/pages/storefront-editor").then((module) => ({ default: module.StorefrontEditor })));
const PublicStorefront = lazy(() => import("@/pages/storefront").then((module) => ({ default: module.PublicStorefront })));
const AdminPage = lazy(() => import("@/pages/admin"));
const LandingPage = lazy(() => import("@/pages/landing"));
const AuthPage = lazy(() => import("@/pages/auth"));
const OverviewPage = lazy(() => import("@/pages/overview"));
const BusinessesPage = lazy(() => import("@/pages/businesses"));
const CampaignsPage = lazy(() => import("@/pages/campaigns"));
const NewCampaignPage = lazy(() => import("@/pages/new-campaign"));
const CampaignDetailPage = lazy(() => import("@/pages/campaign-detail"));
const StudioPage = lazy(() => import("@/pages/studio"));
const ActivityPage = lazy(() => import("@/pages/activity"));
const SettingsPage = lazy(() => import("@/pages/settings"));
const CalendarPage = lazy(() => import("@/pages/calendar"));
const BookingsPage = lazy(() => import("@/pages/bookings"));
const CustomersPage = lazy(() => import("@/pages/customers"));
const ServicesPage = lazy(() => import("@/pages/services"));
const TeamPage = lazy(() => import("@/pages/team"));
const NotFoundPage = lazy(() => import("@/pages/not-found"));

function RouteFallback() {
  return (
    <div className="mx-auto min-h-[60vh] max-w-6xl px-4 py-12 sm:px-6">
      <PageSkeleton />
    </div>
  );
}

function RequireWorkspace() {
  const location = useLocation();
  const auth = useAuth();
  if (auth.isPending) return <RouteFallback />;
  if (auth.error instanceof ApiClientError && auth.error.status === 401) {
    const returnTo = location.pathname + location.search + location.hash;
    return <Navigate to={`/auth?${new URLSearchParams({ returnTo })}`} replace />;
  }
  if (!auth.data) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <h1 className="text-2xl text-forest">The workspace could not load</h1>
        <Button onClick={() => void auth.refetch()}>Try again</Button>
      </div>
    );
  }
  return <Outlet />;
}

function RequirePlatformAdmin() {
  const auth = useAuth();
  if (auth.isPending) return <RouteFallback />;
  if (!auth.data && auth.error instanceof ApiClientError && auth.error.status === 401) {
    return <Navigate to="/auth?returnTo=%2Fadmin" replace />;
  }
  if (!auth.data) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <h1 className="text-2xl text-forest">Admin access could not be verified</h1>
        <Button onClick={() => void auth.refetch()}>Try again</Button>
      </div>
    );
  }
  if (!auth.data.platformAdmin) return <Navigate to="/app/overview" replace />;
  return <Outlet />;
}

function StorefrontEntry() {
  const { slug = "" } = useParams();
  const auth = useAuth();
  const account = auth.data?.auth;
  const canEdit = account?.role === "owner" || account?.role === "admin";
  const editor = useQuery({
    queryKey: ["storefront-editor", account?.userId, account?.ownerId, slug],
    queryFn: () => api.storefrontEditor(slug),
    enabled: canEdit && Boolean(slug),
    retry: false,
  });
  if (auth.isPending || (canEdit && editor.isPending)) return <RouteFallback />;
  if (canEdit && editor.data) {
    return <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8"><StorefrontEditor businessId={editor.data.businessId} /></div>;
  }
  return <PublicStorefront />;
}

function WorkspaceRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/payment/return" element={<PaymentReturn />} />
      <Route path="/shop/:slug" element={<StorefrontEntry />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route element={<RequireWorkspace />}>
        <Route path="/app" element={<AppShell />}>
          <Route index element={<Navigate to="/app/overview" replace />} />
          <Route path="overview" element={<OverviewPage />} />
          <Route path="businesses/:businessId/verification" element={<MerchantVerification />} />
          <Route path="businesses/:businessId/storefront" element={<StorefrontEditor />} />
          <Route path="businesses" element={<BusinessesPage />} />
          <Route path="campaigns" element={<CampaignsPage />} />
          <Route path="campaigns/new" element={<NewCampaignPage />} />
          <Route path="campaigns/:campaignId" element={<CampaignDetailPage />} />
          <Route path="studio" element={<StudioPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="team" element={<TeamPage />} />
          <Route path="activity" element={<ActivityPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route element={<RequirePlatformAdmin />}>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/app/admin" element={<Navigate to="/admin" replace />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  const slug = storefrontSubdomain();
  if (slug) return <Suspense fallback={<RouteFallback />}><PublicStorefront hostSlug={slug} /></Suspense>;
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<RouteFallback />}>
        <WorkspaceRoutes />
      </Suspense>
    </>
  );
}
