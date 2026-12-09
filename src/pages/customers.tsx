import { BusinessFilter } from "@/components/operations-select";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, PageSkeleton, Button, Field, Input, Callout } from "@/components/ui";
import { useBusinesses, useCustomers, useCreateCustomer } from "@/lib/queries";

export default function CustomersPage() {
  const businesses = useBusinesses();
  const [selectedBusiness, setBusinessId] = useState<string>();
  const businessOptions = businesses.data?.businesses ?? [];
  const businessId = selectedBusiness ?? businessOptions[0]?.id ?? "";
  const { data, isError, error, isPending } = useCustomers(businessId || undefined);
  const create = useCreateCustomer();
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const rows = data?.customers ?? [];

  if (businesses.isPending || isPending) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Client records for one business at a time."
        actions={
          <div className="w-full sm:w-56">
            <BusinessFilter items={businessOptions} value={businessId} onChange={setBusinessId} />
          </div>
        }
      />
      {isError ? <p className="text-sm text-clay">Could not load customers: {error.message}</p> : null}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-line">
            {rows.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">No customers yet.</p>
            ) : (
              rows.map((customer) => (
                <div key={customer.id} className="px-5 py-3">
                  <p className="text-sm font-medium text-ink">{customer.name}</p>
                  <p className="text-xs text-muted">{customer.email || customer.phone || "—"}</p>
                </div>
              ))
            )}
          </div>
        </Card>
        <Card className="min-w-0 p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Add customer</h2>
          <form className="mt-4 space-y-4" onSubmit={(event) => {
            event.preventDefault();
            create.mutate({ ...form, ...(businessId ? { businessId } : {}) }, {
              onSuccess: () => setForm({ name: "", email: "", phone: "" }),
            });
          }}>
            <Field label="Full name" htmlFor="customer-name">
              <Input id="customer-name" required autoComplete="name" value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Email" htmlFor="customer-email" optional>
              <Input id="customer-email" type="email" autoComplete="email" value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </Field>
            <Field label="Phone" htmlFor="customer-phone" optional>
              <Input id="customer-phone" type="tel" autoComplete="tel" value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </Field>
            {create.error && <Callout tone="danger">{create.error.message}</Callout>}
            {!businessId && businessOptions.length > 0 && <p className="text-sm text-muted">Select a business to add a customer.</p>}
            <Button type="submit" loading={create.isPending}
              disabled={!form.name.trim() || (!businessId && businessOptions.length > 0)}>Add customer</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
