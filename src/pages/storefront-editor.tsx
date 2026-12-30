import { WorkspaceBilling } from "@/components/workspace-billing";
import { ContactNumber } from "@/components/storefront-fields";
import { MediaGrid } from "@/components/storefront-media-grid";
import { detectedCountry } from "@/lib/countries";
import { useCallback, useDeferredValue, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Button, Callout, Field, Input, Modal, PageSkeleton, Select, Textarea, buttonClass } from "@/components/ui";
import { api, ApiClientError, apiErrorMessage, apiUrl, type StorefrontContent, type StorefrontDraft, type StorefrontSearch, type StorefrontTheme } from "@/lib/api";
import { storefrontDomain, storefrontUrl } from "@/lib/storefront-host";
import { useAuth } from "@/lib/queries";
import { defaultStorefrontTheme, StorefrontView } from "@/pages/storefront";
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { ReactNode } from "react";

type Block = StorefrontContent["blocks"][number];
type MediaTarget = number | "gallery" | "logo" | "banner";

function SearchTerms({ search, empty }: { search?: StorefrontSearch | null; empty: string }) {
  if (!search) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">{search.source === "automatic" ? "From storefront copy" : "Custom phrases"}</p>
      {search.keywords.length ? <ul className="flex flex-wrap gap-1.5">
        {search.keywords.map((keyword) => <li key={keyword} className="max-w-full break-words rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-forest">{keyword}</li>)}
      </ul> : <p className="text-sm text-muted">No phrases found.</p>}
    </div>
  );
}

function SortableSection({ id, title, locked, onMove, children }: {
  id: string; title: string; locked: boolean; onMove: (offset: number) => void; children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: locked });
  return (
    <section ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper px-2 py-1.5 ${isDragging ? "z-10 ring-2 ring-forest/30" : ""}`}>
      <div className="flex min-w-0 items-center gap-1">
        <button ref={setActivatorNodeRef} type="button" disabled={locked} {...attributes} {...listeners}
          aria-keyshortcuts="ArrowUp ArrowDown" onKeyDown={(event) => {
            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
            event.preventDefault();
            const handle = event.currentTarget;
            onMove(event.key === "ArrowUp" ? -1 : 1);
            requestAnimationFrame(() => handle.focus());
          }}
          aria-label={`Reorder ${title || "section"}`} className="grid size-9 shrink-0 touch-none cursor-grab place-items-center rounded-lg text-forest hover:bg-ivory active:cursor-grabbing">
          <GripVertical className="size-4" aria-hidden />
        </button>
        <h3 className="min-w-0 truncate text-sm font-semibold text-forest">{title || "Untitled section"}</h3>
      </div>
      {children}
    </section>
  );
}

function ThemeControls({ theme, onChange }: { theme: StorefrontTheme; onChange: (theme: StorefrontTheme) => void }) {
  const update = <K extends keyof StorefrontTheme,>(key: K, value: StorefrontTheme[K]) => onChange({ ...theme, [key]: value });
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Header color" htmlFor="theme-accent">
        <Input id="theme-accent" type="color" className="h-10 p-1" value={theme.accent} onChange={(event) => update("accent", event.target.value)} />
      </Field>
      <Field label="Page color" htmlFor="theme-surface">
        <Input id="theme-surface" type="color" className="h-10 p-1" value={theme.surface} onChange={(event) => update("surface", event.target.value)} />
      </Field>
      <Field label="Typeface" htmlFor="theme-font">
        <Select id="theme-font" value={theme.font} onChange={(event) => update("font", event.target.value as StorefrontTheme["font"])}>
          <option value="classic">Classic</option><option value="sans">Sans serif</option><option value="serif">Serif</option>
        </Select>
      </Field>
      <Field label="Text size" htmlFor="theme-scale">
        <Select id="theme-scale" value={theme.scale} onChange={(event) => update("scale", event.target.value as StorefrontTheme["scale"])}>
          <option value="compact">Small</option><option value="standard">Regular</option><option value="large">Large</option>
        </Select>
      </Field>
      <Field label="Header alignment" htmlFor="theme-alignment">
        <Select id="theme-alignment" value={theme.alignment} onChange={(event) => update("alignment", event.target.value as StorefrontTheme["alignment"])}>
          <option value="start">Left</option><option value="center">Center</option><option value="end">Right</option>
        </Select>
      </Field>
      <Field label="Gallery position" htmlFor="theme-gallery">
        <Select id="theme-gallery" value={theme.galleryPosition} onChange={(event) => update("galleryPosition", event.target.value as StorefrontTheme["galleryPosition"])}>
          <option value="before">Above sections</option><option value="after">Below sections</option>
        </Select>
      </Field>
      <Field label="Banner image focus" htmlFor="theme-banner">
        <Select id="theme-banner" value={theme.bannerPosition} onChange={(event) => update("bannerPosition", event.target.value as StorefrontTheme["bannerPosition"])}>
          <option value="top">Top</option><option value="center">Center</option><option value="bottom">Bottom</option>
        </Select>
      </Field>
    </div>
  );
}

export function StorefrontEditor({ businessId: suppliedBusinessId }: { businessId?: string } = {}) {
  const params = useParams();
  const businessId = suppliedBusinessId ?? params.businessId ?? "";
  const auth = useAuth().data?.auth;
  const role = auth?.role;
  const query = useQuery({ queryKey: ["storefront", businessId], queryFn: () => api.storefront(businessId), retry: false });
  if (query.isPending) return <PageSkeleton />;
  if (!query.data) return <Callout title="Storefront could not load">{apiErrorMessage(query.error)}</Callout>;
  if (role !== "owner" && role !== "admin") return (
    <div className="space-y-4">
      <Link to="/app/businesses" className="text-sm underline">Businesses</Link>
      <Callout>Workspace owners and admins can edit and publish the storefront.</Callout>
      <StorefrontView content={query.data.draft} verified={query.data.verified} mediaUrl={(id) => apiUrl(`/api/businesses/${businessId}/storefront/media/${id}`)} />
    </div>
  );
  return <Editor key={businessId} businessId={businessId} initial={query.data} country={auth?.user.countryCode ?? detectedCountry()} />;
}

function Editor({ businessId, initial, country }: { businessId: string; initial: StorefrontDraft; country: string }) {
  const cache = useQueryClient();
  const [params, setParams] = useSearchParams();
  const reference = params.get("publication");
  const [checkoutRevision, setCheckoutRevision] = useState<number | null>(null);
  const [returnDismissed, setReturnDismissed] = useState(false);
  const [waitingSince] = useState(Date.now);
  const [pollingExpired, setPollingExpired] = useState(false);
  useEffect(() => {
    if (!reference) return;
    const timer = window.setTimeout(() => setPollingExpired(true), Math.max(0, 120000 - (Date.now() - waitingSince)));
    return () => window.clearTimeout(timer);
  }, [reference, waitingSince]);
  const publication = useQuery({
    queryKey: ["paid-storefront-publication", reference],
    queryFn: () => api.paidStorefrontPublication(reference!),
    enabled: Boolean(reference),
    retry: false,
    refetchInterval: (query) => !pollingExpired && query.state.data?.status === "waiting" ? 2500 : false,
  });
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial.draft);
  const [sectionIds, setSectionIds] = useState<string[]>(() => initial.draft.blocks.map(() => crypto.randomUUID()));
  const [selectedSection, setSelectedSection] = useState<string | undefined>(() => sectionIds[0]);
  const selectedIndex = selectedSection ? sectionIds.indexOf(selectedSection) : -1;
  const selectedBlock = draft.blocks[selectedIndex];
  const preview = useDeferredValue(draft);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const [mobile, setMobile] = useState(true);
  const [hostname, setHostname] = useState("");
  const [keywords, setKeywords] = useState(() => initial.draft.keywords?.join(", ") ?? "");
  const domain = storefrontDomain();
  const searchKeywords = [...new Set(keywords.split(",").map((keyword) => keyword.trim().toLowerCase()).filter(Boolean))];
  const invalidKeywords = searchKeywords.length > 8 || searchKeywords.some((keyword) => keyword.length < 2 || keyword.length > 64);
  const nextSearch = searchKeywords.length
    ? { keywords: searchKeywords, source: "custom" as const }
    : saved.search?.draft?.source === "automatic" && draft === saved.draft ? saved.search.draft : null;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved.draft)
    || searchKeywords.join(",") !== (saved.draft.keywords ?? []).join(",");
  const action = useMutation({
    mutationFn: async (mode: "save" | "publish" | "unpublish" | "reload" | "claim") => {
      if (mode === "reload") return { row: await api.storefront(businessId) };
      if (mode === "claim") return { row: await api.claimStorefrontHostname(businessId, saved.revision, hostname) };
      if (mode === "save" || mode === "publish") {
        if (invalidKeywords) {
          throw new Error("Enter up to eight search phrases, each between 2 and 64 characters.");
        }
        const content = { ...draft, keywords: searchKeywords };
        try {
          return { row: await api.saveStorefront(businessId, saved.revision, content, mode === "publish") };
        } catch (error) {
          if (mode !== "publish" || !(error instanceof ApiClientError) || error.code !== "subscription_required") throw error;
          const row = dirty || !saved.revision ? await api.saveStorefront(businessId, saved.revision, content, false) : saved;
          return { row, needsBasic: true };
        }
      }
      return { row: await api.setStorefrontPublication(businessId, saved.revision, false) };
    },
    onSuccess: ({ row, needsBasic }, mode) => {
      if (needsBasic) setCheckoutRevision(row.revision);
      const next = { ...row, verified: row.verified ?? saved.verified, search: row.search ?? saved.search };
      setSaved(next);
      if (mode === "reload") {
        const ids = row.draft.blocks.map(() => crypto.randomUUID());
        setSectionIds(ids);
        setSelectedSection(ids[0]);
      }
      if (mode === "reload" || mode === "save" || mode === "publish") setKeywords(row.draft.keywords?.join(", ") ?? "");
      if (mode !== "unpublish" && mode !== "claim") setDraft(row.draft);
      cache.setQueryData(["storefront", businessId], next);
      for (const slug of [row.slug, row.hostnameSlug]) {
        if (slug) void cache.invalidateQueries({ queryKey: ["public-storefront", slug] });
      }
    },
  });

  const paidStatus = publication.data?.businessId === businessId ? publication.data.status : undefined;
  const refreshPublished = action.mutate;
  useEffect(() => {
    if (paidStatus === "published") refreshPublished("reload");
  }, [paidStatus, refreshPublished]);

  function dismissPaymentReturn() {
    setReturnDismissed(true);
    const next = new URLSearchParams(params);
    for (const key of ["publication", "billing", "reference", "trxref"]) next.delete(key);
    setParams(next, { replace: true });
  }

  const mediaUrl = useCallback((id: string) => apiUrl(`/api/businesses/${businessId}/storefront/media/${id}`), [businessId]);
  const upload = useMutation({
    mutationFn: ({ file }: { file: File; target: MediaTarget }) => {
      const limit = file.type.startsWith("video/") ? 24 : 8;
      if (file.size > limit * 1024 * 1024) throw new Error(`Choose a file no larger than ${limit} MB.`);
      return api.uploadStorefrontMedia(businessId, file);
    },
    onSuccess: ({ id }, { target }) => setDraft((current) => {
      if (target === "logo" || target === "banner") return { ...current, [target]: id };
      if (target === "gallery") return { ...current, gallery: [...(current.gallery ?? []), id] };
      return { ...current, blocks: current.blocks.map((block, index) => index === target
        ? { ...block, media: [...(block.media ?? []), id] } : block) };
    }),
  });
  const brandImage = (target: "logo" | "banner") => (
    <div className="space-y-2">
      <Field label={target === "logo" ? "Business logo" : "Store banner"} htmlFor={`media-${target}`}
        hint={target === "logo" ? "Square image recommended, up to 8 MB." : "Wide image recommended, up to 8 MB."}>
        <Input id={`media-${target}`} type="file" accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) upload.mutate({ file, target });
          }} />
      </Field>
      {draft[target] && <Button type="button" variant="secondary" size="sm" onClick={() => setDraft({ ...draft, [target]: undefined })}>
        Remove {target}
      </Button>}
    </div>
  );
  const mediaField = (target: number | "gallery", ids: string[]) => (
    <div className="space-y-2">
      <Field label={target === "gallery" ? "Gallery media" : "Section media"} htmlFor={`media-${target}`}
        hint="JPEG, PNG or WebP up to 8 MB. MP4 or WebM up to 24 MB. Eight files per section.">
        <Input id={`media-${target}`} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          disabled={ids.length >= 8 || upload.isPending} onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) upload.mutate({ file, target });
          }} />
      </Field>
      <MediaGrid ids={ids} url={mediaUrl} onRemove={(id) => {
        const remaining = ids.filter((value) => value !== id);
        if (target === "gallery") setDraft({ ...draft, gallery: remaining });
        else if (draft.blocks[target]) updateBlock(target, { ...draft.blocks[target], media: remaining });
      }} />
    </div>
  );

  function updateBlock(index: number, block: Block) {
    setDraft({ ...draft, blocks: draft.blocks.map((item, position) => position === index ? block : item) });
  }

  function moveBlock(index: number, target: number) {
    if (upload.isPending || target < 0 || target >= draft.blocks.length || target === index) return;
    if (index < 0 || index >= draft.blocks.length) return;
    setSectionIds((ids) => arrayMove(ids, index, target));
    setDraft((current) => ({ ...current, blocks: arrayMove(current.blocks, index, target) }));
  }

  function addBlock(type: Block["type"]) {
    const title = { product: "Product or service", about: "About us", location: "Location and hours" }[type];
    const block: Block = type === "product" ? { type, title, description: "", price: "" } : { type, title, description: "" };
    const id = crypto.randomUUID();
    setSectionIds((ids) => [...ids, id]);
    setSelectedSection(id);
    setDraft({ ...draft, blocks: [...draft.blocks, block] });
  }

  return (
    <main className="space-y-6">
      {checkoutRevision !== null && (
        <Modal open title={saved.publishedAt ? "Activate Basic to publish updates" : "Activate Basic to publish"}
          description="Your draft is saved. Tulivu will publish it as soon as Paystack confirms your payment and Basic activates."
          size="sm" onClose={() => setCheckoutRevision(null)}>
          <WorkspaceBilling publication={{ businessId, revision: checkoutRevision }} />
        </Modal>
      )}
      {reference && !returnDismissed && (
        <Modal open title={paidStatus === "published" ? "Storefront published" : "Storefront payment"}
          size="sm" onClose={dismissPaymentReturn}>
          {paidStatus === "published" ? (
            <div className="space-y-3">
              <p className="text-sm text-muted">Basic is active and your storefront is live.</p>
              {saved.slug && <Link className={buttonClass()} to={storefrontUrl(saved.slug, saved.hostnameSlug)}
                target="_blank" rel="noopener">Open storefront</Link>}
            </div>
          ) : paidStatus === "draft_changed" ? (
            <Callout tone="warning">Basic is active. The draft changed during checkout, so your latest edits are saved for you to review and publish.</Callout>
          ) : publication.isError || (publication.data && !paidStatus) ? (
            <Callout tone="warning">Tulivu could not load this payment’s publish status. Your draft is saved.</Callout>
          ) : (
            <div className="space-y-3" role="status">
              <p className="text-sm text-muted">{pollingExpired
                ? "Confirmation is taking longer than usual. Your saved draft will publish when Paystack confirms payment and Basic activates."
                : "Waiting for Paystack confirmation. Your saved draft will publish automatically."}</p>
              {pollingExpired && <Button variant="secondary" onClick={() => void publication.refetch()}>Check payment status</Button>}
            </div>
          )}
        </Modal>
      )}
      <header className="space-y-2">
        <Link to="/app/businesses" className="text-sm underline">Businesses</Link>
        <h1 className="text-3xl font-semibold text-forest">Storefront builder</h1>
        <Link to={`/app/businesses/${businessId}/verification`} className="text-sm underline">Verify business for payments</Link>
        <p className="text-sm text-muted">
          {saved.publishedAt ? "Published. New edits stay in the draft until you publish again." : "Build a storefront and publish it when you’re ready."}
        </p>
        {saved.slug && saved.publishedAt && <Link to={storefrontUrl(saved.slug, saved.hostnameSlug)} target="_blank" rel="noopener" className="text-sm underline">Open published storefront</Link>}
      </header>
      {
        <section className="space-y-2 border-y border-line py-4" aria-labelledby="storefront-address">
          <h2 id="storefront-address" className="text-lg font-semibold">Storefront address</h2>
          {saved.hostnameSlug ? (
            <div className="space-y-1">
              <p className="break-all text-sm font-semibold">{saved.hostnameSlug}.{domain ?? "tulivu.app"}</p>
              {!domain && <p className="text-xs text-muted">The subdomain will open once storefront hosting is active.</p>}
            </div>
          ) : (
            <form className="max-w-md space-y-3" onSubmit={(event) => { event.preventDefault(); action.mutate("claim"); }}>
              <Field label="Reserve a name" htmlFor="storefront-hostname" hint={`Your storefront address will end in .${domain ?? "tulivu.app"}.`}>
                <Input id="storefront-hostname" required minLength={3} maxLength={32} value={hostname} onChange={(event) => setHostname(event.target.value)} />
              </Field>
              <Button type="submit" variant="secondary" disabled={!saved.revision || action.isPending}>Reserve address</Button>
              {!saved.revision && <p className="mt-1 text-xs text-muted">Save a draft before reserving an address.</p>}
            </form>
          )}
        </section>
      }
      {action.error && <Callout tone="danger">{apiErrorMessage(action.error)} <Button size="sm" variant="secondary" onClick={() => action.mutate("reload")}>Discard edits and reload</Button></Callout>}
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const unnamed = draft.blocks.findIndex((block) => !block.title.trim());
          if (unnamed >= 0) {
            setSelectedSection(sectionIds[unnamed]);
            requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`#title-${unnamed}`)?.reportValidity());
            return;
          }
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          action.mutate(submitter?.getAttribute("value") === "publish" ? "publish" : "save");
        }}>
          <fieldset disabled={action.isPending || upload.isPending} className="space-y-4">
            <Field label="Store name" htmlFor="store-name"><Input id="store-name" required maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <Field label="Introduction" htmlFor="store-intro"><Textarea id="store-intro" maxLength={2000} value={draft.introduction} onChange={(e) => setDraft({ ...draft, introduction: e.target.value })} /></Field>
            <section className="space-y-4 border-t border-line pt-4" aria-labelledby="store-search-heading">
              <h2 id="store-search-heading" className="text-lg font-semibold text-forest">Search keywords</h2>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-forest">Currently published</h3>
                <SearchTerms search={saved.search?.published} empty="No storefront keywords have been published yet." />
              </div>
              <Field label="Draft search phrases" htmlFor="store-keywords" hint="Separate phrases with commas. Leave this blank to generate keywords from your storefront copy.">
                <Textarea id="store-keywords" rows={2} maxLength={528} value={keywords} aria-invalid={invalidKeywords}
                  onChange={(event) => setKeywords(event.target.value)} />
              </Field>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-xs ${invalidKeywords ? "text-red-700" : "text-muted"}`} role="status">
                  {searchKeywords.length} of 8 custom phrases{invalidKeywords ? ". Use 2–64 characters per phrase." : ""}
                </span>
                {saved.search?.published?.keywords.length && !searchKeywords.length ? (
                  <Button type="button" size="sm" variant="secondary" onClick={() => setKeywords(saved.search?.published?.keywords.join(", ") ?? "")}>Edit current phrases</Button>
                ) : null}
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-forest">Next publication</h3>
                <SearchTerms search={invalidKeywords ? null : nextSearch}
                  empty={invalidKeywords ? "Update the draft phrases before publishing." : "Tulivu will generate phrases from the latest storefront copy."} />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Button type="submit" value="publish" size="sm" variant="secondary" disabled={invalidKeywords}>
                  Publish storefront changes
                </Button>
                <p className="text-xs text-muted" role="status">
                  {action.isSuccess && action.variables === "publish" && !action.data?.needsBasic && !dirty ? "Published to your storefront." : "Publishes all changes in this draft."}
                </p>
              </div>
            </section>
            <ContactNumber id="store-phone" label="Phone number" country={country} value={draft.phone}
              onChange={(phone) => setDraft({ ...draft, phone })} />
            <ContactNumber id="store-whatsapp" label="WhatsApp number" country={country} value={draft.whatsapp}
              onChange={(whatsapp) => setDraft({ ...draft, whatsapp })} />
            {upload.isPending && <p role="status" className="text-sm text-muted">Uploading media…</p>}
            {upload.error && <Callout tone="danger">{apiErrorMessage(upload.error)}</Callout>}
            <section className="space-y-4 border-t border-line pt-4">
              <h2 className="text-lg font-semibold text-forest">Brand and theme</h2>
              <div className="grid gap-4 sm:grid-cols-2">{brandImage("logo")}{brandImage("banner")}</div>
              <ThemeControls theme={draft.theme ?? defaultStorefrontTheme} onChange={(theme) => setDraft({ ...draft, theme })} />
            </section>
            <div className="space-y-1 border-t border-line pt-4">
              <h2 className="text-lg font-semibold text-forest">Page sections</h2>
              <p className="text-sm text-muted">Drag sections into order, or use the move buttons.</p>
            </div>
            <DndContext sensors={sensors} collisionDetection={closestCenter}
              accessibility={{ screenReaderInstructions: { draggable: "Use the up and down arrow keys to reorder this section." } }}
              onDragEnd={({ active, over }) => {
              if (over) moveBlock(sectionIds.indexOf(String(active.id)), sectionIds.indexOf(String(over.id)));
            }}>
              <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
                <div className="space-y-3">
                  {draft.blocks.map((block, index) => (
                    <SortableSection key={sectionIds[index]} id={sectionIds[index] ?? String(index)} title={block.title}
                      locked={action.isPending || upload.isPending} onMove={(offset) => moveBlock(index, index + offset)}>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button type="button" size="sm" variant="secondary" aria-pressed={sectionIds[index] === selectedSection}
                          onClick={() => setSelectedSection(sectionIds[index])}>Edit</Button>
                        <Button type="button" size="sm" variant="secondary" disabled={index === 0} onClick={() => moveBlock(index, index - 1)}>Move up</Button>
                        <Button type="button" size="sm" variant="secondary" disabled={index === draft.blocks.length - 1} onClick={() => moveBlock(index, index + 1)}>Move down</Button>
                      </div>
                    </SortableSection>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" disabled={draft.blocks.length >= 30} onClick={() => addBlock("product")}>Add product or service</Button>
              <Button type="button" variant="secondary" disabled={draft.blocks.length >= 30} onClick={() => addBlock("about")}>Add about section</Button>
              <Button type="button" variant="secondary" disabled={draft.blocks.length >= 30} onClick={() => addBlock("location")}>Add location</Button>
            </div>
            {selectedBlock && (
              <section className="space-y-3 rounded-xl border border-line bg-paper p-4" aria-labelledby="section-editor-title" key={selectedSection}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id="section-editor-title" className="text-base font-semibold text-forest">Edit section</h3>
                  <Button type="button" size="sm" variant="secondary" onClick={() => {
                    setSectionIds((ids) => ids.filter((id) => id !== selectedSection));
                    setDraft({ ...draft, blocks: draft.blocks.filter((_, position) => position !== selectedIndex) });
                    setSelectedSection(sectionIds[selectedIndex + 1] ?? sectionIds[selectedIndex - 1]);
                  }}>Remove section</Button>
                </div>
                <Field label="Section title" htmlFor={`title-${selectedIndex}`}><Input id={`title-${selectedIndex}`} required pattern={String.raw`.*\S.*`} maxLength={120} value={selectedBlock.title} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, title: e.target.value })} /></Field>
                <Field label="Description" htmlFor={`description-${selectedIndex}`}><Textarea id={`description-${selectedIndex}`} maxLength={2000} value={selectedBlock.description} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, description: e.target.value })} /></Field>
                {selectedBlock.type === "product" && <Field label="Price and availability" htmlFor={`price-${selectedIndex}`}><Input id={`price-${selectedIndex}`} maxLength={60} value={selectedBlock.price} onChange={(e) => updateBlock(selectedIndex, { ...selectedBlock, price: e.target.value })} /></Field>}
                {selectedBlock.type === "product" && <Field label="Online price in KES (optional)" htmlFor={`checkout-price-${selectedIndex}`}>
                  <Input id={`checkout-price-${selectedIndex}`} type="number" min={1} max={1_000_000} step={0.01}
                    value={selectedBlock.amountMinor === undefined ? "" : selectedBlock.amountMinor / 100}
                    onChange={(event) => updateBlock(selectedIndex, { ...selectedBlock, amountMinor: event.target.value === "" ? undefined : Math.round(Number(event.target.value) * 100) })} />
                </Field>}
                <Field label="Media placement" htmlFor={`media-layout-${selectedIndex}`}>
                  <Select id={`media-layout-${selectedIndex}`} value={selectedBlock.layout ?? "below"} onChange={(event) => updateBlock(selectedIndex, { ...selectedBlock, layout: event.target.value as Block["layout"] })}>
                    <option value="below">Below text</option><option value="above">Above text</option><option value="side">Beside text on wide screens</option>
                  </Select>
                </Field>
                {mediaField(selectedIndex, selectedBlock.media ?? [])}
              </section>
            )}
            <section className="space-y-3 border-t border-line pt-4">
              <h2 className="text-lg font-semibold text-forest">Gallery</h2>
              {mediaField("gallery", draft.gallery ?? [])}
            </section>
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
              <Button type="submit" disabled={invalidKeywords || (!dirty && saved.revision > 0)}>Save draft</Button>
              <Button type="submit" value="publish" variant="secondary" disabled={invalidKeywords}>{saved.publishedAt ? "Publish updates" : "Publish storefront"}</Button>
              {saved.publishedAt && <Button type="button" variant="secondary" onClick={() => action.mutate("unpublish")}>Unpublish</Button>}
              <span role="status" className="text-sm text-muted">{action.isPending ? "Working…" : dirty ? "Unsaved changes" : action.isSuccess && action.variables === "publish" && !action.data?.needsBasic ? "Published" : saved.revision ? "Draft saved" : ""}</span>
            </div>
          </fieldset>
        </form>
        <section className="space-y-3 lg:sticky lg:top-20">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Preview</h2>
            <button type="button" className={buttonClass({ size: "sm", variant: "secondary" })} onClick={() => setMobile(!mobile)}>{mobile ? "Widen preview" : "Show mobile preview"}</button>
          </div>
          <div className={`mx-auto overflow-hidden rounded-xl border border-line lg:max-h-[calc(100dvh-9rem)] lg:overflow-auto ${mobile ? "max-w-[390px]" : ""}`}>
            <StorefrontView content={preview} verified={saved.verified} mediaUrl={mediaUrl} />
          </div>
        </section>
      </div>
    </main>
  );
}
