import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, AlertTriangle, CheckCircle2, Link2, Users } from "lucide-react";
import { api, apiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/queries";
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
    { title: "New users", value: data.signups24h, detail: `Last 24 hours · ${data.users} total`, icon: Users },
    { title: "Workflows running", value: running, detail: "Campaign preparation jobs", icon: Activity },
    { title: "Failures", value: data.failures24h, detail: "Workflows failed in the last 24 hours", icon: AlertTriangle },
    { title: "Awaiting review", value: pendingReviews, detail: "Campaigns needing a decision", icon: CheckCircle2 },
    { title: "Meta connections", value: data.metaAccounts, detail: `Selected accounts across ${data.workspaces} workspaces`, icon: Link2 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Platform operations" description="Signups, campaign workflows, account connections and email delivery."
        actions={<Badge tone={query.isError ? "warning" : "success"}>{query.isError ? "Connection interrupted" : "Updates every 5 seconds"}</Badge>} />
      {query.isError ? <Callout tone="warning">Showing the last successful update from {date(data.asOf)}.</Callout> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map(({ title, value, detail, icon: Icon }) => (
          <Card key={title} className="space-y-3 p-4">
            <span className="flex items-center gap-2 text-sm font-semibold text-forest"><Icon className="h-4 w-4" aria-hidden />{title}</span>
            <p className="font-display text-4xl text-forest">{value}</p>
            <p className="text-xs text-muted">{detail}</p>
          </Card>
        ))}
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
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <EmailPolicy />
        <Records title="Email delivery attempts in the last 24 hours" columns={["Status", "Count"]}
          rows={data.deliveries.map((row) => ({ key: row.status, cells: [label(row.status), row.total] }))} />
      </div>
    </div>
  );
}
