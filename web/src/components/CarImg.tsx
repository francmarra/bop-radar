import { useImages } from "../api/queries";
import { siteHref } from "../lib/site";
import "./CarImg.css";

/** The small official picture, or the site's silhouette when a car has none. Decorative: the name is always beside it. */
export function CarImg({ id }: { id: string }) {
  const images = useImages();
  if (!images) return null; // the API has no pictures
  const size = Object.hasOwn(images, id) ? images[id] : undefined;
  if (size) {
    const [w, h] = size;
    return <img className="car-img" src={siteHref(`img/cars/${encodeURIComponent(id)}-s.webp`)} width={160} height={Math.round((h * 160) / w)} loading="lazy" decoding="async" alt="" />;
  }
  return (
    <span className="car-img car-sil" aria-hidden="true">
      <svg viewBox="0 0 160 64" fill="currentColor">
        <path d="M6 44c0-5 3-8 9-9l22-4 20-13c3-2 6-3 10-3h36c5 0 9 2 12 5l14 11 22 4c5 1 7 4 7 8v4c0 2-2 4-4 4h-9a15 15 0 0 0-30 0H56a15 15 0 0 0-30 0H10c-2 0-4-2-4-4z" />
        <circle cx="41" cy="50" r="10" />
        <circle cx="127" cy="50" r="10" />
      </svg>
    </span>
  );
}
