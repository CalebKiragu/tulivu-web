import { BusinessFilter } from "@/components/operations-select";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, PageSkeleton, Button, Field, Input, Textarea, Callout } from "@/components/ui";
import { useBusinesses, useServices, useCreateService } from "@/lib/queries";

export default function ServicesPage() {
  const businesses = useBusinesses();
  const [selectedBusiness, setBusinessId] = useState<string>();
  const businessOptions = businesses.data?.businesses ?? [];
  const businessId = selectedBusiness ?? businessOptions[0]?.id ?? "";
  const { data, isError, error, isPending } = useServices(businessId || undefined);
  const create = useCreateService();
  const [form, setForm] = useState({
    name: "",
    description: "",
    durationMinutes: 60,
    priceCents: 0,
    category: "General",
  });
  const rows = data?.services ?? [];

  if (businesses.isPending || isPending) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services"
        description="Treatments and offerings available for booking."
        actions={
          <div className="w-full sm:w-56">
            <BusinessFilter items={businessOptions} value={businessId} onChange={setBusinessId} />
          </div>
        }
      />
      {isError ? <p className="text-sm text-clay">Could not load services: {error.message}</p> : null}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-line">
            {rows.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">No services yet.</p>
            ) : (
              rows.map((service) => (
                <div key={service.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-ink">{service.name}</p>
                    <p className="text-xs text-muted">{service.durationMinutes}m · {service.category || "General"}</p>
                  </div>
                  <span className="text-xs font-semibold text-forest">
                    {(service.priceCents / 100).toFixed(2)} {service.currency}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
        <Card className="min-w-0 p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Add service</h2>
          <form className="mt-4 space-y-4" onSubmit={(event) => {
            event.preventDefault();
            create.mutate({ ...form, ...(businessId ? { businessId } : {}) }, {
              onSuccess: () => setForm({ name: "", description: "", durationMinutes: 60, priceCents: 0, category: "General" }),
            });
          }}>
            <Field label="Service name" htmlFor="service-name">
              <Input id="service-name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Description" htmlFor="service-description" optional>
              <Textarea id="service-description" rows={2} value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Duration (min)" htmlFor="service-duration">
                <Input id="service-duration" type="number" min={15} step={15} required value={form.durationMinutes}
                  onChange={(event) => setForm({ ...form, durationMinutes: Number(event.target.value) })} />
              </Field>
              <Field label="Price (cents)" htmlFor="service-price">
                <Input id="service-price" type="number" min={0} step={1} required value={form.priceCents}
                  onChange={(event) => setForm({ ...form, priceCents: Number(event.target.value) })} />
              </Field>
            </div>
            <Field label="Category" htmlFor="service-category">
              <Input id="service-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
            </Field>
            {create.error && <Callout tone="danger">{create.error.message}</Callout>}
            {!businessId && businessOptions.length > 0 && <p className="text-sm text-muted">Select a business to add a service.</p>}
            <Button type="submit" loading={create.isPending}
              disabled={!form.name.trim() || form.durationMinutes <= 0 || (!businessId && businessOptions.length > 0)}>Add service</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
