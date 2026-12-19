import { Button } from "./ui";

export function MediaGrid({ ids, url, onRemove }: { ids: string[]; url: (id: string) => string; onRemove?: (id: string) => void }) {
  if (!ids.length) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {ids.map((id, index) => (
        <li key={id} className="min-w-0">
          {/\.(mp4|webm)$/.test(id)
            ? <video src={url(id)} className="aspect-square w-full rounded-lg bg-forest object-contain" controls preload="metadata" aria-label={`Gallery video ${index + 1}`} />
            : <a href={url(id)} target="_blank" rel="noopener" aria-label={`Open full-size image ${index + 1}`}>
                <img src={url(id)} alt={`Storefront image ${index + 1}`} className="aspect-square w-full rounded-lg object-cover" loading="lazy" />
              </a>}
          {onRemove && <Button type="button" variant="secondary" size="sm" className="mt-2" onClick={() => onRemove(id)}>Remove media</Button>}
        </li>
      ))}
    </ul>
  );
}
