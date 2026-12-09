#!/usr/bin/env node
// Smaller copies of the images the homepage shows first (12/3: Google's lab test
// had the homepage lead photo at ~11 s, a 1080px original shown 357px wide).
//
// The site serves public/ raw (no next/image), so the browser can only pick a
// smaller file if one exists. For every recent story cover (the pool the
// homepage lead and Top Stories come from) this writes an 800px-wide WebP
// next to the original (cover.jpg -> cover.w800.webp), and a 400px one for
// Jersey of the Day images (shown 92px wide). Then it rewrites
// lib/imageVariants.json, which lib/imageVariants.ts turns into srcset.
//
// Idempotent and additive: existing variants are kept, never re-encoded.
// Runs at the end of scripts/compress-images.mjs; also runnable alone:
//   node scripts/image-variants.mjs

import sharp from "sharp";
import { promises as fs } from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { allNbaCourtImages } from "../lib/nbaCourts.mjs";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const MANIFEST = path.join(ROOT, "lib", "imageVariants.json");
const RECENT_DAYS = 21; // covers of posts dated or updated this recently
const COVER_W = 800;
const JOTD_W = 400;
const COURT_W = 640;
const WEBP = { quality: 72, effort: 5 };
const VARIANT_RE = /\.w(\d+)\.webp$/;

const variantPath = (src, w) => src.replace(/\.[a-z0-9]+$/i, `.w${w}.webp`);

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/** Covers of recent or homepage-pinned posts. */
async function recentCovers() {
  const dir = path.join(ROOT, "content", "posts");
  const cut = new Date(Date.now() - RECENT_DAYS * 86_400_000).toISOString().slice(0, 10);
  const out = new Set();
  for (const f of await fs.readdir(dir)) {
    if (!f.endsWith(".md") && !f.endsWith(".mdx")) continue;
    const text = await fs.readFile(path.join(dir, f), "utf8");
    const fm = text.split(/^---\s*$/m)[1] ?? "";
    const cover = /^coverImage:\s*["']?([^"'\n]+?)["']?\s*$/m.exec(fm)?.[1];
    if (!cover || !cover.startsWith("/")) continue;
    const dates = [/^date:\s*["']?(\d{4}-\d{2}-\d{2})/m, /^updatedDate:\s*["']?(\d{4}-\d{2}-\d{2})/m]
      .map((re) => re.exec(fm)?.[1])
      .filter(Boolean)
      .sort();
    const pinned = /^homepageHero:/m.test(fm);
    if (pinned || (dates.length && dates[dates.length - 1] >= cut)) out.add(cover);
  }
  return out;
}

/** Jersey of the Day images, for entries from two weeks back onward. */
async function jotdImages() {
  const out = new Set();
  try {
    const data = JSON.parse(await fs.readFile(path.join(ROOT, "content", "data", "jersey-of-the-day.json"), "utf8"));
    const cut = new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10);
    const walk = (v, key) => {
      if (Array.isArray(v)) return v.forEach((x) => walk(x));
      if (v && typeof v === "object") {
        const date = v.date ?? key;
        if (typeof v.image === "string" && v.image.startsWith("/") && (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") || date >= cut)) out.add(v.image);
        for (const [k, x] of Object.entries(v)) if (x && typeof x === "object") walk(x, k);
      }
    };
    walk(data);
  } catch {
    /* no JOTD data: nothing to add */
  }
  return out;
}

async function makeVariant(src, w, log) {
  const abs = path.join(PUBLIC, src);
  if (!(await exists(abs)) || VARIANT_RE.test(src) || /\.(svg|gif)$/i.test(src)) return;
  const out = path.join(PUBLIC, variantPath(src, w));
  if (await exists(out)) return;
  const meta = await sharp(abs).metadata().catch(() => null);
  // Only worth it when the original is clearly wider than the variant.
  if (!meta?.width || meta.width < w * 1.2) return;
  await sharp(abs).rotate().resize({ width: w, withoutEnlargement: true }).webp(WEBP).toFile(out);
  log.push(variantPath(src, w));
}

/** Every variant on disk, keyed by its original's web path. */
async function buildManifest() {
  const manifest = {};
  async function* walk(dir) {
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) yield* walk(full);
      else if (VARIANT_RE.test(e.name)) yield full;
    }
  }
  const imagesDir = path.join(PUBLIC, "images");
  if (!(await exists(imagesDir))) return manifest;
  for await (const full of walk(imagesDir)) {
    const web = "/" + path.relative(PUBLIC, full).split(path.sep).join("/");
    const w = Number(VARIANT_RE.exec(web)[1]);
    const base = web.replace(VARIANT_RE, "");
    // Find the original next to it, whatever its extension.
    let orig = null;
    for (const ext of [".jpg", ".jpeg", ".png", ".webp", ".avif"]) {
      if (await exists(path.join(PUBLIC, base + ext))) {
        orig = base + ext;
        break;
      }
    }
    if (!orig) continue; // original renamed or removed; variant is orphaned
    const meta = await sharp(path.join(PUBLIC, orig)).metadata().catch(() => null);
    if (!meta?.width) continue;
    const entry = (manifest[orig] ??= { w: meta.width, v: [] });
    entry.v.push([w, web]);
  }
  const sorted = {};
  for (const k of Object.keys(manifest).sort()) {
    manifest[k].v.sort((a, b) => a[0] - b[0]);
    sorted[k] = manifest[k];
  }
  return sorted;
}

export async function makeImageVariants({ dry = false } = {}) {
  const log = [];
  if (!dry) {
    for (const src of await recentCovers()) await makeVariant(src, COVER_W, log);
    for (const src of await jotdImages()) await makeVariant(src, JOTD_W, log);
    // NBA court strips on game cards (lib/nbaCourts.mjs), shown ~350-400px wide.
    for (const src of allNbaCourtImages()) await makeVariant(src, COURT_W, log);
  }
  const manifest = await buildManifest();
  if (!dry) await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 1) + "\n", "utf8");
  console.log(`Image variants:  ${log.length} new, ${Object.keys(manifest).length} originals with a smaller copy (lib/imageVariants.json)`);
  return log;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  makeImageVariants({ dry: process.argv.includes("--dry-run") }).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
