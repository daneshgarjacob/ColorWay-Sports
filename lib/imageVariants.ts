import manifest from "@/lib/imageVariants.json";

// Smaller WebP copies of recent covers and Jersey of the Day images, written by
// scripts/image-variants.mjs (run by scripts/compress-images.mjs). The site
// serves public/ raw, so srcset is how a phone gets an 800px file instead of
// the 1080-1600px original. Server-only: keep this out of client components so
// the manifest never ships in a JS bundle.

type Entry = { w: number; v: [number, string][] };
const VARIANTS = manifest as unknown as Record<string, Entry>;

/** The smallest copy at least `minW` wide (e.g. the 640px court strips), else the original. */
export function smallCopy(src: string, minW: number): string {
  const e = VARIANTS[src];
  return e?.v.find(([w]) => w >= minW)?.[1] ?? src;
}

/** `srcSet` for an image, or undefined when no smaller copy exists (the plain src is used). */
export function srcSetFor(src: string | undefined | null): string | undefined {
  if (!src) return undefined;
  const e = VARIANTS[src];
  if (!e || e.v.length === 0) return undefined;
  return [...e.v.map(([w, p]) => `${p} ${w}w`), `${src} ${e.w}w`].join(", ");
}
