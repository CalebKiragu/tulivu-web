import { MerchantVerificationQueue } from "./merchant-verification";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Activity, AlertTriangle, CheckCircle2, Link2, Users } from "lucide-react";
import { api, apiErrorMessage } from "@/lib/api";
import { useAuth, useLogout } from "@/lib/queries";
import { Wordmark } from "@/components/brand";
import { AdminAnnouncements } from "@/components/admin-announcements";
import { EmailPolicy } from "@/components/email-preferences";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Callout, Card, PageSkeleton } from "@/components/ui";

const date = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const label = (value: string) => value === "published_demo" ? "Launch preview" : value.replace(/[_.]/g, " ");

function Records({ title, columns, rows }: {
  title: string;
  columns: string[];
  rows: { key: string; cells: ReactNode[] }[];
}) {
  return (
    <Card className="min-w-0 overflow-hidden">
      <h2 className="border-b border-line px-5 py-4 text-lg text-forest">{title}</h2>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-xs">
            <thead><tr className="bg-paper text-muted">
              {columns.map((column) => <th key={column} scope="col" className="px-5 py-3 font-semibold">{column}</th>)}
            </tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.key} className="border-t border-line">
                {row.cells.map((cell, index) => <td key={columns[index]} className="px-5 py-3">{cell}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="px-5 py-6 text-sm text-muted">No records yet.</p>}
    </Card>
  );
}

export default function AdminPage() {
  const auth = useAuth();
  const logout = useLogout();
  const navigate = useNavigate();
  const admin = Boolean(auth.data?.platformAdmin);
  const query = useQuery({
    queryKey: ["admin-dashboard", auth.data?.auth.userId],
    queryFn: api.adminDashboard,
    enabled: admin,
    refetchInterval: 5_000,
    staleTime: 0,
    retry: false,
  });
  if (auth.isPending || (admin && query.isPending)) return <PageSkeleton />;
  if (!admin) return <Callout tone="warning">Platform administrator access is required.</Callout>;
  if (!query.data) return (
    <Callout tone="warning" title="The dashboard could not load">
      <p>{apiErrorMessage(query.error)}</p>
      <Button variant="secondary" className="mt-3" onClick={() => void query.refetch()}>Retry dashboard</Button>
    </Callout>
  );

  const data = query.data;
  const running = data.workflowCounts.find(({ status }) => status === "running")?.total ?? 0;
  const pendingReviews = data.campaignCounts.find(({ status }) => status === "needs_review")?.total ?? 0;
  const metrics = [
    { title: "Total users", value: data.users, detail: `Across ${data.workspaces} workspaces`, icon: Users },
    { title: "New signups", value: data.signups24h, detail: "Last 24 hours", icon: Users },
    { title: "Workflows running", value: running, detail: "Campaign preparation jobs", icon: Activity },
    { title: "Failures", value: data.failures24h, detail: "Workflows failed in the last 24 hours", icon: AlertTriangle },
    { title: "Awaiting review", value: pendingReviews, detail: "Campaigns needing a decision", icon: CheckCircle2 },
    { title: "Meta connections", value: data.metaAccounts, detail: `Selected accounts across ${data.workspaces} workspaces`, icon: Link2 },
  ];

  const funnel = [
    { label: "Workspace owners", count: data.funnel.owners },
    { label: "Added a business", count: data.funnel.businesses },
    { label: "Created a campaign", count: data.funnel.campaigns },
    { label: "Started a workflow", count: data.funnel.started },
    { label: "Completed a workflow", count: data.funnel.completed },
  ];
  const trends = [
    { field: "signups", label: "Signups" },
    { field: "campaigns", label: "Campaigns created" },
    { field: "workflowStarts", label: "Workflows started" },
    { field: "workflowCompletions", label: "Workflows completed" },
  ] as const;

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link to="/admin" aria-label="Tulivu platform admin"><Wordmark /></Link>
          <nav className="flex items-center gap-3 text-sm" aria-label="Admin navigation">
            <a href="#communications" className="text-muted hover:text-forest">Communications</a>
            <Link to="/app/overview" className="text-muted hover:text-forest">Merchant workspace</Link>
            <Button variant="secondary" size="sm" loading={logout.isPending}
              onClick={() => logout.mutate(undefined, { onSuccess: () => navigate("/auth", { replace: true }) })}>Sign out</Button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1400px] space-y-6 px-5 py-8 sm:px-8">
      <PageHeader title="Platform operations" description="Signups, campaign workflows, account connections and email delivery."
        actions={<Badge tone={query.isError ? "warning" : "success"}>{query.isError ? "Connection interrupted" : "Updates every 5 seconds"}</Badge>} />
      {query.isError ? <Callout tone="warning">Showing the last successful update from {date(data.asOf)}.</Callout> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {metrics.map(({ title, value, detail, icon: Icon }) => (
          <Card key={title} className="space-y-3 p-4">
            <span className="flex items-center gap-2 text-sm font-semibold text-forest"><Icon className="h-4 w-4" aria-hidden />{title}</span>
            <p className="font-display text-4xl text-forest">{value}</p>
            <p className="text-xs text-muted">{detail}</p>
          </Card>
        ))}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Card className="space-y-4 p-5">
          <div>
            <h2 className="text-lg text-forest">Activity trends</h2>
            <p className="text-xs text-muted">Last 14 days in Nairobi time. Today’s counts are partial.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {trends.map(({ field, label }) => {
              const max = Math.max(1, ...data.trends.map((point) => point[field]));
              return (
                <div key={field} className="rounded-xl border border-line p-3">
                  <h3 className="text-xs font-semibold text-forest">{label}</h3>
                  <ol className="mt-2 flex h-16 items-end gap-1" aria-label={`${label} by day`}>
                    {data.trends.map((point) => (
                      <li key={point.day} title={`${point.day}: ${point[field]}`} className="min-w-0 flex-1 rounded-t bg-forest/70"
                        style={{ height: `${Math.max(3, point[field] / max * 100)}%` }}>
                        <span className="sr-only">{point.day}: {point[field]}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-1 flex justify-between text-[10px] text-muted">
                    <span>{data.trends[0]?.day}</span><span>{data.trends.at(-1)?.day}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
        <Card className="space-y-4 p-5">
          <div>
            <h2 className="text-lg text-forest">Onboarding drop-offs</h2>
            <p className="text-xs text-muted">Owners of workspaces created in the last 30 days. Users may still be progressing.</p>
          </div>
          <ol className="space-y-3">
            {funnel.map((step, index) => {
              const last = funnel[index - 1]?.count;
              const lost = last === undefined ? null : last - step.count;
              const percent = last ? Math.round((lost ?? 0) / last * 100) : null;
              return (
                <li key={step.label} className="space-y-1">
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="font-semibold text-forest">{step.label}</span>
                    <span>{step.count}{lost !== null && percent !== null ? <span className="ml-2 text-muted">{lost} fewer ({percent}%)</span> : null}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                    <div className="h-full rounded-full bg-leaf" style={{ width: `${data.funnel.owners ? step.count / data.funnel.owners * 100 : 0}%` }} />
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
      <Records title="Campaign workflows" columns={["Campaign", "Status", "Stage", "Started"]}
        rows={data.recentRuns.map((row) => ({ key: row.id, cells: [row.campaign, label(row.status), row.stage ?? "—", date(row.startedAt)] }))} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Records title="Recent signups" columns={["Name", "Email", "Joined"]}
          rows={data.recentUsers.map((row) => ({ key: row.id, cells: [row.displayName, row.email, date(row.createdAt)] }))} />
        <Records title="Recent campaigns" columns={["Campaign", "Status", "Updated"]}
          rows={data.recentCampaigns.map((row) => ({ key: row.id, cells: [row.name, label(row.status), date(row.updatedAt)] }))} />
      </div>
      <Records title="Campaign statuses" columns={["Status", "Campaigns"]}
        rows={data.campaignCounts.map((row) => ({ key: row.status, cells: [label(row.status), row.total] }))} />
      <Records title="Audit activity" columns={["Event", "Actor", "Time"]}
        rows={data.activity.map((row) => ({ key: row.id, cells: [label(row.type), row.actor, date(row.createdAt)] }))} />
      <div id="communications" className="grid scroll-mt-4 items-start gap-4 xl:grid-cols-2">
        <EmailPolicy />
        <AdminAnnouncements />
        <Records title="Email delivery attempts in the last 24 hours" columns={["Status", "Count"]}
          rows={data.deliveries.map((row) => ({ key: row.status, cells: [label(row.status), row.total] }))} />
      </div>
        <MerchantVerificationQueue />
      </main>
    </div>
  );
}
