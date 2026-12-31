// Copies each subscriber's team line into beehiiv so an issue can open with
//   {{Team This Week | <fallback>}}
// (beehiiv Free plan: merge tags are the only per-reader content.)
//
// Runs during the Vercel build, where BEEHIIV_API_KEY and BEEHIIV_PUBLICATION_ID
// already live; it is a no-op anywhere those are missing. It never fails the
// build and never prints an email address, only counts.
//
// A subscriber's team is the page they signed up on (utm_campaign, e.g.
// "detroit-lions") or the first team in their "Team Alerts" field. The lines
// come from content/data/newsletter-team-lines.json, written by
// scripts/gen-newsletter-team-lines.ts before each issue.
import fs from "fs";

const KEY = process.env.BEEHIIV_API_KEY;
const PUB = process.env.BEEHIIV_PUBLICATION_ID;
const LINE_FIELD = "Team This Week";
const TEAM_FIELD = "Signup Team";
const ALERT_FIELD = process.env.BEEHIIV_TEAM_FIELD || "Team Alerts";
const BASE = `https://api.beehiiv.com/v2/publications/${PUB}`;

async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path.split("?")[0]} -> ${res.status} ${JSON.stringify(json).slice(0, 200)}`);
  return json;
}

async function main() {
  if (!KEY || !PUB) return console.log("[team-lines] no beehiiv env here, skipped");
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")
    return console.log("[team-lines] not a production build, skipped");
  const { lines, names, generated } = JSON.parse(fs.readFileSync("content/data/newsletter-team-lines.json", "utf8"));

  // Make sure both fields exist.
  const fields = await api("GET", "/custom_fields?limit=100");
  const have = new Set((fields.data ?? []).map((f) => f.display));
  for (const display of [LINE_FIELD, TEAM_FIELD]) {
    if (!have.has(display)) {
      await api("POST", "/custom_fields", { kind: "string", display });
      console.log(`[team-lines] created field "${display}"`);
    }
  }

  // Read every active subscriber and work out what their two fields should be.
  const updates = [];
  let total = 0;
  let withTeam = 0;
  let cursor;
  do {
    const page = await api(
      "GET",
      `/subscriptions?expand[]=custom_fields&status=active&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
    );
    for (const sub of page.data ?? []) {
      total++;
      const cf = Object.fromEntries((sub.custom_fields ?? []).map((f) => [f.name, f.value ?? ""]));
      const alert = String(cf[ALERT_FIELD] ?? "").split(",")[0].split(":")[1];
      const slug = [alert, sub.utm_campaign].find((s) => s && lines[s]);
      const wantLine = slug ? lines[slug] : "";
      const wantTeam = slug ? names[slug] : "";
      if (slug) withTeam++;
      const change = [];
      if ((cf[LINE_FIELD] ?? "") !== wantLine)
        change.push(wantLine ? { name: LINE_FIELD, value: wantLine } : { name: LINE_FIELD, delete: true });
      if ((cf[TEAM_FIELD] ?? "") !== wantTeam)
        change.push(wantTeam ? { name: TEAM_FIELD, value: wantTeam } : { name: TEAM_FIELD, delete: true });
      if (change.length) updates.push({ subscription_id: sub.id, custom_fields: change });
    }
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);

  for (let i = 0; i < updates.length; i += 1000) {
    await api("PUT", "/subscriptions/bulk_actions", { subscriptions: updates.slice(i, i + 1000) });
  }
  console.log(
    `[team-lines] lines from ${generated}: ${total} active subscribers, ${withTeam} with a team, ${updates.length} updated`,
  );
}

main().catch((e) => console.log(`[team-lines] sync failed, build continues: ${e.message}`));
