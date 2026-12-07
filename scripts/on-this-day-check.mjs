#!/usr/bin/env node
// On This Day In Uniforms stock check, for the morning routine.
// Reports which of the next 14 days (US Eastern, starting today) have no entry
// in content/data/on-this-day.json, and flags entries missing a required field.
//
//   node scripts/on-this-day-check.mjs          # next 14 days
//   node scripts/on-this-day-check.mjs 30       # next 30 days
//
// Exits 1 if any day in the window is empty, so it can gate a routine.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(path.join(root, "content/data/on-this-day.json"), "utf8"));
const days = Math.max(1, Number(process.argv[2]) || 14);

const REQUIRED = ["year", "league", "teams", "headline", "text", "sourceUrl", "sourceName"];
const BANNED = /sportslogos\.net|uni-?watch/i;

const todayEt = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const start = new Date(`${todayEt}T12:00:00Z`);
const label = (d) => d.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "long", day: "numeric" });

const empty = [];
const stocked = [];
for (let i = 0; i < days; i++) {
  const d = new Date(start.getTime() + i * 86_400_000);
  const key = d.toISOString().slice(5, 10);
  const n = (data[key] ?? []).length;
  (n ? stocked : empty).push(`${key}  ${label(d)}${n ? `  (${n})` : ""}`);
}

const problems = [];
for (const [key, entries] of Object.entries(data)) {
  if (!/^\d{2}-\d{2}$/.test(key)) problems.push(`${key}: key is not MM-DD`);
  for (const e of entries) {
    const missing = REQUIRED.filter((f) => e[f] === undefined || e[f] === "" || (Array.isArray(e[f]) && !e[f].length));
    if (missing.length) problems.push(`${key} ${e.year ?? "?"}: missing ${missing.join(", ")}`);
    if (BANNED.test(JSON.stringify(e))) problems.push(`${key} ${e.year}: banned source`);
    if (e.relatedSlug) {
      try {
        readFileSync(path.join(root, "content/posts", `${e.relatedSlug}.md`));
      } catch {
        problems.push(`${key} ${e.year}: relatedSlug "${e.relatedSlug}" has no post`);
      }
    }
  }
}

console.log(`On This Day check, next ${days} days from ${todayEt} (ET)\n`);
console.log(empty.length ? `NO ENTRY (${empty.length}):\n  ${empty.join("\n  ")}` : "Every day is stocked.");
console.log(`\nStocked (${stocked.length}):\n  ${stocked.join("\n  ") || "none"}`);
if (problems.length) console.log(`\nData problems (${problems.length}):\n  ${problems.join("\n  ")}`);
process.exit(empty.length || problems.length ? 1 : 0);
