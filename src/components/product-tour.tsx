import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "./ui";

const steps = [
  { path: "/app/businesses", anchor: "business", title: "Add your business", body: "Start with your business name, what you sell, and who you serve. Tulivu uses these details to prepare relevant campaigns." },
  { path: "/app/businesses", anchor: "storefront", title: "Give customers somewhere to go", body: "Open Storefront on your business card to publish a page. You can use that link in your ads or send customers to an existing product page." },
  { path: "/app/settings", anchor: "provider", title: "Connect an ad account", body: "Use Settings to connect Meta and see available accounts and performance. Google campaign preparation is available while account linking is being built." },
  { path: "/app/campaigns", anchor: "campaign", title: "Start your first campaign", body: "Choose New campaign, select your business, and describe the product or storefront you want to promote. Set a budget and review what Tulivu prepares." },
] as const;

export function ProductTour({ onClose }: { onClose: (start: boolean) => void }) {
  const [index, setIndex] = useState(0);
  const [highlight, setHighlight] = useState<DOMRect | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const step = steps[index] ?? steps[0];
  const last = index === steps.length - 1;

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      element?.close();
    };
  }, []);

  useEffect(() => {
    if (pathname !== step.path) navigate(step.path, { replace: true });
  }, [navigate, pathname, step.path]);

  useEffect(() => {
    let frame = 0;
    let scrolled = false;
    function position() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const matching = document.querySelector<HTMLElement>(`[data-tour="${step.anchor}"]`);
        const target = matching ?? document.querySelector<HTMLElement>("[data-tour-heading]");
        if (matching && !scrolled) {
          const bounds = matching.getBoundingClientRect();
          if (bounds.top < 70 || bounds.bottom > window.innerHeight * 0.8) matching.scrollIntoView({ block: "center" });
          scrolled = true;
        }
        const rect = target?.getBoundingClientRect();
        setHighlight(rect && rect.height > 0 && rect.bottom <= window.innerHeight ? rect : null);
      });
    }
    position();
    const workspace = document.querySelector("[data-tour-workspace]");
    const observer = new MutationObserver(position);
    if (workspace) observer.observe(workspace, { childList: true, subtree: true });
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position);
    };
  }, [step.anchor, pathname]);

  return (
    <dialog ref={dialog} aria-labelledby="product-tour-title" aria-describedby="product-tour-body"
      onCancel={(event) => { event.preventDefault(); onClose(false); }}
      className="fixed inset-x-3 bottom-3 top-auto m-0 ml-auto w-auto max-w-[30rem] overflow-visible rounded-2xl border border-line bg-paper p-0 text-forest shadow-lift backdrop:bg-transparent sm:inset-x-6 sm:bottom-6">
      {highlight ? (
        <div aria-hidden className="pointer-events-none fixed rounded-xl ring-2 ring-gold shadow-[0_0_0_200vmax_rgba(15,38,32,0.58)]"
          style={{ top: highlight.top - 4, left: highlight.left - 4, width: highlight.width + 8, height: highlight.height + 8 }} />
      ) : <div aria-hidden className="pointer-events-none fixed inset-0 bg-forest/60" />}
      <div className="relative space-y-3 rounded-2xl bg-paper p-5 sm:p-6">
        <p className="text-xs font-medium text-muted">Workspace tour · {index + 1} of {steps.length}</p>
        <h2 id="product-tour-title" className="text-2xl font-semibold">{step.title}</h2>
        <p id="product-tour-body" className="text-sm leading-6 text-muted">{step.body}</p>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Button size="sm" variant="secondary" onClick={() => onClose(false)}>Close tour</Button>
          {index > 0 && <Button size="sm" variant="secondary" onClick={() => setIndex(index - 1)}>Back</Button>}
          <Button size="sm" className="ml-auto" onClick={() => last ? onClose(true) : setIndex(index + 1)}>
            {last ? "Go to Businesses" : "Next"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
