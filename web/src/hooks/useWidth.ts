import { useEffect, useRef, useState } from "react";

/** The element's width in CSS px, so an SVG can be drawn 1:1 and its text keeps its size on a phone. */
export function useWidth<T extends Element>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const seen = new ResizeObserver(() => el.clientWidth && setWidth(el.clientWidth));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return [ref, width] as const;
}
