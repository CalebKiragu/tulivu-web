import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { BusinessFilter, OperationsSelect } from "@/components/operations-select";
import { Card, PageSkeleton, Button, Badge, Field, Input, Callout } from "@/components/ui";
import {
  useBusinesses,
  useCalendar,
  useStaff,
  useServices,
  useCustomers,
  useCreateBooking,
} from "@/lib/queries";
import type { OpsBookingInput } from "@/lib/api";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export default function CalendarPage() {
  const [date, setDate] = useState(todayKey());
  const [selectedBusiness, setBusinessId] = useState("");
  const businesses = useBusinesses();
  const businessOptions = businesses.data?.businesses ?? [];
  const businessId = businessOptions.find(({ id }) => id === selectedBusiness)?.id ?? businessOptions[0]?.id ?? "";
  const cal = useCalendar(date, businessId || undefined);
  const staff = useStaff(businessId || undefined);
  const services = useServices(businessId || undefined);
  const customers = useCustomers(businessId || undefined);
  const createBooking = useCreateBooking();
  const [form, setForm] = useState({ customerId: "", staffId: "", serviceId: "", startsAt: `${todayKey()}T09:00` });

  const items = cal.data?.items ?? [];

  if (businesses.isPending || cal.isPending || staff.isPending || services.isPending || customers.isPending) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        description="Day view of appointments, scoped to one business."
        actions={
          <div className="grid w-full gap-3 min-[400px]:grid-cols-2 sm:w-auto sm:grid-cols-[minmax(9rem,13rem)_minmax(9rem,11rem)]">
            <BusinessFilter items={businessOptions} value={businessId} all={false} onChange={(value) => {
              setBusinessId(value);
              setForm({ customerId: "", serviceId: "", staffId: "", startsAt: `${date}T09:00` });
            }} />
            <Field label="Calendar date" htmlFor="calendar-date" className="min-w-0">
              <Input id="calendar-date" type="date" value={date} onChange={(event) => {
                setForm((current) => ({ ...current, startsAt: `${event.target.value}T09:00` }));
                setDate(event.target.value);
              }} />
            </Field>
          </div>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Card className="p-0 overflow-hidden">
          <div className="border-b border-line px-5 py-3"><p className="text-sm font-semibold text-forest">Appointments</p></div>
          <div className="divide-y divide-line">
            {items.length === 0 ? <p className="px-5 py-6 text-sm text-muted">No appointments for this day.</p> : items.map((item) => (
              <div key={item.booking.id} className="flex items-center gap-4 px-5 py-3">
                <div className="w-16 text-right">
                  <p className="text-xs font-semibold text-ink">
                    {new Date(item.booking.startsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-ink">{item.customer.name} · {item.service.name}</p>
                  <p className="text-xs text-muted">{item.staff.name}</p>
                </div>
                <Badge tone={item.booking.status === "confirmed" ? "success" : "neutral"}>{item.booking.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card className="min-w-0 p-5 sm:p-6">
          <h2 className="text-xl font-semibold">New booking</h2>
          <p className="mt-1 text-sm text-muted">Duration and price come from the selected service.</p>
          <form className="mt-4 space-y-4" onSubmit={(event) => {
            event.preventDefault();
            if (!form.customerId || !form.staffId || !form.serviceId || !businessId || !form.startsAt) return;
            const input: OpsBookingInput = {
              customerId: form.customerId,
              staffId: form.staffId,
              serviceId: form.serviceId,
              startsAt: new Date(form.startsAt).toISOString(),
              businessId,
              source: "admin",
              idempotencyKey: crypto.randomUUID(),
            };
            createBooking.mutate(input, {
              onSuccess: () => setForm({ customerId: "", staffId: "", serviceId: "", startsAt: `${date}T09:00` }),
            });
          }}>
            <OperationsSelect id="booking-client" label="Client" required value={form.customerId}
              onChange={(event) => setForm({ ...form, customerId: event.target.value })}>
              <option value="">Select client</option>
              {(customers.data?.customers ?? []).map((customer) => (
                <option key={customer.id} value={customer.id}>{customer.name}</option>
              ))}
            </OperationsSelect>
            <OperationsSelect id="booking-service" label="Service" required value={form.serviceId}
              onChange={(event) => setForm({ ...form, serviceId: event.target.value })}>
              <option value="">Select service</option>
              {(services.data?.services ?? []).map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} ({service.durationMinutes} min · {(service.priceCents / 100).toFixed(2)} {service.currency})
                </option>
              ))}
            </OperationsSelect>
            <OperationsSelect id="booking-staff" label="Staff member" required value={form.staffId}
              onChange={(event) => setForm({ ...form, staffId: event.target.value })}>
              <option value="">Select staff</option>
              {(staff.data?.staff ?? []).map((member) => (
                <option key={member.id} value={member.id}>{member.name}</option>
              ))}
            </OperationsSelect>
            <Field label="Start date and time" htmlFor="booking-start" className="min-w-0">
              <Input id="booking-start" type="datetime-local" required value={form.startsAt}
                onChange={(event) => setForm({ ...form, startsAt: event.target.value })} />
            </Field>
            {createBooking.error && <Callout tone="danger">{createBooking.error.message}</Callout>}
            {!businessId && <p className="text-sm text-muted">Add a business before creating a booking.</p>}
            <Button type="submit" loading={createBooking.isPending}
              disabled={!businessId || !form.customerId || !form.serviceId || !form.staffId || !form.startsAt}>Create booking</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
