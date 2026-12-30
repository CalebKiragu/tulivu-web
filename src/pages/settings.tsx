import { WorkspaceBilling } from "@/components/workspace-billing";
import { GoogleAdsAccount } from "@/components/google-ads";
import { MetaAccount } from "@/components/meta-account";
import { EmailPreferences } from "@/components/email-preferences";
import { useEffect, useState } from "react";
import {
  Brain,
  CircuitBoard,
  Database,
  Image as ImageIcon,
  KeyRound,
  Save,
  ShieldCheck,
} from "lucide-react";
import { CURRENCIES, formatDate, type CurrencyCode } from "@tulivu/shared";
import { PageHeader, SectionHeading } from "@/components/page-header";
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  PageSkeleton,
  Skeleton,
  SectionLabel,
  Select,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { apiErrorMessage } from "@/lib/api";
import {
  usePlatforms,
  useSettings,
  useUpdateSettings,
} from "@/lib/queries";

function ProviderRow({
  label,
  value,
  detail,
  icon,
  configured,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
  configured?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line bg-[#fffdf8] px-4 py-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest/[0.055] text-forest">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">{label}</p>
          {configured !== undefined ? (
            <Badge tone={configured ? "success" : "gold"}>{configured ? "Configured" : "Demo fallback"}</Badge>
          ) : null}
        </div>
        <p className="mt-1 text-xs font-semibold text-forest">{value}</p>
        <p className="mt-0.5 text-[10px] leading-4 text-muted">{detail}</p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const settings = useSettings();
  const platforms = usePlatforms();
  const update = useUpdateSettings();
  const { push } = useToast();

  const [workspaceLabel, setWorkspaceLabel] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>("KES");

  const preferences = settings.data?.preferences ?? {};
  const savedLabel = settings.data?.workspace.name ?? "Workspace";
  const savedCurrency = (typeof preferences.defaultCurrency === "string" ? preferences.defaultCurrency : "KES") as CurrencyCode;
  const dirty = workspaceLabel.trim() !== savedLabel || defaultCurrency !== savedCurrency;

  useEffect(() => {
    if (!settings.data) return;
    setWorkspaceLabel(settings.data.workspace.name);
    setDefaultCurrency(
      (typeof settings.data.preferences.defaultCurrency === "string"
        ? settings.data.preferences.defaultCurrency
        : "KES") as CurrencyCode,
    );
  }, [settings.data]);

  if (settings.isLoading) return <PageSkeleton />;

  if (settings.isError || !settings.data) {
    return (
      <Card>
        <div className="p-6 text-center">
          <p className="text-sm font-semibold text-forest">Settings could not load</p>
          <p className="mx-auto mt-1 max-w-md text-[11px] leading-5 text-muted">
            The API did not respond. Check the server and try again.
          </p>
          <Button className="mt-4" onClick={() => void settings.refetch()}>
            Try again
          </Button>
        </div>
      </Card>
    );
  }

  const provider = settings.data.provider;

  async function save() {
    try {
      await update.mutateAsync({
        workspaceLabel: workspaceLabel.trim() || "Workspace",
        defaultCurrency,
      });
      push({ title: "Settings saved", description: "Workspace preferences were updated.", tone: "success" });
    } catch (error) {
      push({ title: "Settings were not saved", description: apiErrorMessage(error), tone: "error" });
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Settings"
        title={
          <>
            Calm defaults, <span className="italic text-leaf">clear boundaries.</span>
          </>
        }
        description="Manage your workspace preferences and check advertising platform availability."
      />

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <SectionHeading
              title="Workspace"
              description={`Seeded ${formatDate(settings.data.workspace.createdAt, "datetime")} · isolated to this browser session`}
            />
          </div>
          <div className="space-y-4 p-5">
            <Field label="Workspace label" htmlFor="workspace-label" hint="Shown in the sidebar and on exported packages.">
              <Input
                id="workspace-label"
                value={workspaceLabel}
                onChange={(event) => setWorkspaceLabel(event.target.value)}
                maxLength={80}
                placeholder="Workspace"
              />
            </Field>
            <Field label="Default currency" htmlFor="default-currency" hint="Used when creating a new business or campaign.">
              <Select
                id="default-currency"
                value={defaultCurrency}
                onChange={(event) => setDefaultCurrency(event.target.value as CurrencyCode)}
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.code} · {currency.label}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={save} loading={update.isPending} disabled={!dirty}>
                <Save className="h-3.5 w-3.5" aria-hidden />
                Save preferences
              </Button>
              {dirty ? <span className="text-[10px] font-medium text-gold-deep">Unsaved changes</span> : null}
            </div>

            <div className="rounded-xl border border-line bg-paper/60 px-4 py-3">
              <div className="flex items-center gap-2 text-forest">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                <p className="text-[10px] font-bold uppercase tracking-[0.1em]">Isolation</p>
              </div>
              <p className="mt-1.5 text-[10px] leading-4 text-muted">
                Workspace access is checked on the server for each request.
              </p>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <SectionHeading
              title="Providers"
              description="Model-agnostic by design. The mock provider is a first-class path."
            />
          </div>
          <div className="space-y-3 p-5">
            <ProviderRow
              label="Text model"
              value={provider.modelConfigured ? provider.modelName : "Mock provider"}
              detail={`${provider.modelProvider} · ${provider.workflowMode} workflow`}
              icon={<Brain className="h-4 w-4" aria-hidden />}
              configured={provider.modelConfigured}
            />
            <ProviderRow
              label="Image model"
              value={provider.imageProvider}
              detail="Generated imagery is optional. Template creatives always work."
              icon={<ImageIcon className="h-4 w-4" aria-hidden />}
            />
            <ProviderRow
              label="Research"
              value={provider.researchProvider}
              detail="Without a live research provider, audience work is explicitly labelled as hypothesis."
              icon={<CircuitBoard className="h-4 w-4" aria-hidden />}
            />
            <ProviderRow
              label="Persistence"
              value={provider.persistence === "postgres" ? "PostgreSQL" : "Embedded PGlite"}
              detail={
                provider.persistence === "postgres"
                  ? "DATABASE_URL is configured. The same schema and migrations are used."
                  : "Local development uses PGlite. Set DATABASE_URL for PostgreSQL."
              }
              icon={<Database className="h-4 w-4" aria-hidden />}
            />
            {Object.keys(provider.taskModels).length > 0 ? (
              <div className="rounded-xl border border-line bg-paper/60 px-4 py-3">
                <SectionLabel>Task profiles</SectionLabel>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Object.entries(provider.taskModels).map(([task, model]) => (
                    <span
                      key={task}
                      className="rounded-full border border-line bg-[#fffdf8] px-2 py-1 text-[9px] font-medium text-ink"
                    >
                      {task}: {model}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            <p className="flex items-start gap-2 px-1 text-[10px] leading-4 text-muted">
              <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              Provider keys live in server environment variables. They are never sent to this page, stored in the
              browser or included in exports.
            </p>
          </div>
        </Card>
      </div>

      <div data-tour="provider" className="space-y-5"><MetaAccount /><GoogleAdsAccount /></div>
      <WorkspaceBilling />
      <EmailPreferences />

      <Card className="overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <SectionHeading title="Advertising platforms" description="Prepare campaigns for Meta and Google." />
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          {platforms.isPending ? (
            <>
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
            </>
          ) : platforms.isError ? (
            <Button variant="secondary" onClick={() => void platforms.refetch()}>Retry platform status</Button>
          ) : platforms.data.capabilities.filter((capability) => capability.id !== "meta").map((capability) => {
            const supported = capability.mode === "live" && capability.supportsPublishing;
            return (
              <div key={capability.id} className="rounded-xl border border-line bg-[#fffdf8] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-forest">{capability.label}</p>
                  <Badge tone="neutral">{supported ? "Account required" : "Manual setup"}</Badge>
                </div>
                <p className="mt-2 text-xs leading-5 text-muted">
                  {supported
                    ? "An authorized ad account is required to publish."
                    : "Export an approved campaign package and finish setup in the ad platform."}
                </p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
