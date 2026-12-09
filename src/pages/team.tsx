import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/page-header";
import { Button, Callout, Card, EmptyState, Field, Input, PageSkeleton, Select, buttonClass } from "@/components/ui";
import { apiErrorMessage, type OpsHours } from "@/lib/api";
import { useBusinesses, useCreateStaff, useHours, useSaveHours, useStaff } from "@/lib/queries";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const emptyStaff = { name: "", title: "", email: "" };

function weekFrom(rows: OpsHours[]) {
  return days.map((_, weekday) => {
    const row = rows.find((item) => item.weekday === weekday);
    return { weekday, opensAt: row?.opensAt ?? "09:00", closesAt: row?.closesAt ?? "17:00", isClosed: row ? row.isClosed === 1 : weekday === 0 };
  });
}

export default function TeamPage() {
  const businesses = useBusinesses();
  const [selected, setSelected] = useState("");
  const rows = businesses.data?.businesses ?? [];
  const business = rows.find(({ id }) => id === selected) ?? rows[0];

  return (
    <div className="space-y-6">
      <PageHeader title="Team & Hours" description="Manage your staff and set the hours your business is open." />
      {businesses.isPending ? <PageSkeleton /> : businesses.isError ? (
        <Callout tone="danger" title="Businesses couldn’t load">
          <p>{apiErrorMessage(businesses.error)}</p>
          <Button size="sm" variant="secondary" className="mt-3" onClick={() => void businesses.refetch()}>Try again</Button>
        </Callout>
      ) : !business ? (
        <Card className="p-5">
          <EmptyState title="Add a business to get started" description="Staff and opening hours are saved to a business."
            action={<Link to="/app/businesses" className={buttonClass()}>Go to Businesses</Link>} />
        </Card>
      ) : (
        <>
          <Field label="Business" htmlFor="team-business" className="max-w-md">
            <div className="relative">
              <Select id="team-business" value={business.id} onChange={(event) => setSelected(event.target.value)}>
                {rows.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </Select>
              <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest" />
            </div>
          </Field>
          <BusinessTeam key={business.id} businessId={business.id} />
        </>
      )}
    </div>
  );
}

function BusinessTeam({ businessId }: { businessId: string }) {
  const staff = useStaff(businessId);
  const create = useCreateStaff();
  const [form, setForm] = useState(emptyStaff);
  const staffRows = staff.data?.staff ?? [];

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
      <Card className="min-w-0 p-5 sm:p-6 xl:col-start-1 xl:row-start-1">
        <h2 className="text-xl font-semibold">Team</h2>
        {staff.isPending ? <p role="status" className="mt-3 text-sm text-muted">Loading staff…</p> : staff.isError ? (
          <Callout tone="danger" className="mt-3">
            {apiErrorMessage(staff.error)} <Button size="sm" variant="secondary" onClick={() => void staff.refetch()}>Try again</Button>
          </Callout>
        ) : staffRows.length ? (
          <ul className="mt-3 divide-y divide-line">
            {staffRows.map((member) => (
              <li key={member.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                <span className="break-words text-sm font-semibold text-forest">{member.name}</span>
                {member.title && <span className="break-words text-sm text-muted">{member.title}</span>}
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-muted">No staff yet. Add a team member to see them here.</p>}
      </Card>
      <Card className="p-5 sm:p-6 xl:col-start-2 xl:row-span-2 xl:row-start-1">
        <h2 className="text-xl font-semibold">Add staff</h2>
        <form className="mt-4 space-y-4" onSubmit={(event) => {
          event.preventDefault();
          create.mutate({ ...form, businessId }, { onSuccess: () => setForm(emptyStaff) });
        }}>
          <Field label="Full name" htmlFor="staff-name">
            <Input id="staff-name" autoComplete="name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </Field>
          <Field label="Job title" htmlFor="staff-title" optional>
            <Input id="staff-title" autoComplete="organization-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </Field>
          <Field label="Email" htmlFor="staff-email" optional>
            <Input id="staff-email" autoComplete="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </Field>
          {create.error && <Callout tone="danger">{apiErrorMessage(create.error)}</Callout>}
          {create.isSuccess && <p role="status" className="text-sm text-leaf">Team member added.</p>}
          <Button type="submit" loading={create.isPending} disabled={!form.name.trim()}>Add staff</Button>
        </form>
      </Card>
      <div className="min-w-0 xl:col-start-1 xl:row-start-2">
        <BusinessHours businessId={businessId} />
      </div>
    </div>
  );
}

function BusinessHours({ businessId }: { businessId: string }) {
  const hours = useHours(businessId);
  const save = useSaveHours();
  const [draft, setDraft] = useState<ReturnType<typeof weekFrom> | null>(null);
  const week = draft ?? weekFrom(hours.data?.hours ?? []);

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-xl font-semibold">Business hours</h2>
      <p className="mt-1 text-sm text-muted">Set opening and closing times, or mark a day closed.</p>
      {hours.isPending ? <p role="status" className="mt-4 text-sm text-muted">Loading business hours…</p> : hours.isError ? (
        <Callout tone="danger" className="mt-4">
          {apiErrorMessage(hours.error)} <Button variant="secondary" size="sm" onClick={() => void hours.refetch()}>Try again</Button>
        </Callout>
      ) : (
        <form className="mt-4" onSubmit={(event) => {
          event.preventDefault();
          save.mutate({ businessId, hours: week }, { onSuccess: () => setDraft(null) });
        }}>
          <fieldset disabled={save.isPending} className="divide-y divide-line border-y border-line">
            <legend className="sr-only">Weekly opening hours</legend>
            {week.map((day) => {
              const label = days[day.weekday];
              function edit(changes: Partial<typeof day>) {
                setDraft(week.map((row) => row.weekday === day.weekday ? { ...row, ...changes } : row));
              }

              return (
                <div key={day.weekday} role="group" aria-label={label}
                  className="grid grid-cols-2 items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[minmax(5rem,0.8fr)_repeat(2,minmax(0,1fr))_auto]">
                  <p className="col-start-1 row-start-1 text-sm font-semibold text-forest">{label}</p>
                  {day.isClosed ? <p className="col-span-2 col-start-1 row-start-2 text-sm text-muted sm:col-start-2 sm:row-start-1">Closed all day</p> : (
                    <>
                      <label className="col-start-1 row-start-2 min-w-0 text-xs text-muted sm:col-start-2 sm:row-start-1">
                        <span>Opens</span>
                        <Input aria-label={`${label} opening time`} className="mt-1 min-w-0 px-2" type="time" value={day.opensAt} required
                          onChange={(event) => edit({ opensAt: event.target.value })} />
                      </label>
                      <label className="col-start-2 row-start-2 min-w-0 text-xs text-muted sm:col-start-3 sm:row-start-1">
                        <span>Closes</span>
                        <Input aria-label={`${label} closing time`} className="mt-1 min-w-0 px-2" type="time" value={day.closesAt} required
                          onChange={(event) => edit({ closesAt: event.target.value })} />
                      </label>
                    </>
                  )}
                  <label className="col-start-2 row-start-1 flex min-h-10 items-center justify-self-end gap-2 text-sm text-muted sm:col-start-4">
                    <input type="checkbox" aria-label={`Closed on ${label}`} className="h-4 w-4 accent-forest"
                      checked={day.isClosed} onChange={(event) => edit({ isClosed: event.target.checked })} />
                    Closed
                  </label>
                </div>
              );
            })}
          </fieldset>
          {save.error && <Callout tone="danger" className="mt-4">{apiErrorMessage(save.error)}</Callout>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="submit" loading={save.isPending}>Save hours</Button>
            {save.isSuccess && !draft && <p role="status" className="text-sm text-leaf">Hours saved.</p>}
          </div>
        </form>
      )}
    </Card>
  );
}
