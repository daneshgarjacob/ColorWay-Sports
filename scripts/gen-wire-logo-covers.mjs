// Words-plus-logo covers for Wire items that would otherwise fall back to the
// generic "The Wire" brand tile in the feed (lib/news.ts newsThumb). Same build
// as scripts/gen-nevada-new-logo-cover.mjs: team-color field, the real logo
// large on the left, stacked headline on the right, white ColorWay lockup.
// Set the item's `image` to the output and `imageStyle: "full"`.
// 3:2 at 1500x1000. Usage: node scripts/gen-wire-logo-covers.mjs <key> (or "all")
import sharp from 'sharp';
import os from 'node:os';
import { mkdir } from 'node:fs/promises';

const W = 1500, H = 1000;
const OUT = 'public/images/posts/news';
const LOCKUP = `${os.homedir()}/Desktop/ColorWay Sports/BRAND - START HERE/Logos (all uses)/wordmark-lockup-white.png`;
const F = 'Hanken Grotesk, Helvetica Neue, Arial, sans-serif';

const CONFIGS = {
  // 12/4 NSN records story. The Nevada Wolf is the university's own file from
  // the unr.edu brand release (navy art on white), tinted white.
  'nevada-rebrand-cost': {
    base: '#0f2a55', deep: '#071735', accent: '#b9c2cf',
    logo: 'public/images/posts/nevada-new-wolf-pack-logo-2026/nevada-wolf-new.png',
    tintWhite: true, logoWidth: 640,
    eyebrow: 'NEVADA REBRAND',
    lines: [['$1.76M', 124, '#fff'], ['FOR A', 84, '#fff'], ['NEW WOLF.', 84, 'accent']],
    sub: 'Plus the logos it turned down',
  },
  // 11/30: the 76ers post their Specter jersey.
  '76ers-specter-reveal': {
    base: '#1d2a5c', deep: '#0b1230', accent: '#ed174c',
    logo: 'assets/logos-hires/teams/nba-philadelphia-76ers.png',
    disc: true, logoHeight: 300,
    eyebrow: 'PHILADELPHIA 76ERS',
    lines: [['SPECTER', 112, '#fff'], ['REVEALED.', 112, 'accent']],
    sub: 'Black, with red stars on the shoulders',
  },
  // 11/30: NBA Cup quarterfinal jerseys and courts.
  'nba-cup-quarterfinals': {
    base: '#17408b', deep: '#0a1d45', accent: '#c9d3e6',
    logo: 'assets/logos-hires/leagues/nba.png',
    disc: true, logoHeight: 300,
    eyebrow: 'NBA CUP QUARTERFINALS',
    lines: [['STATEMENT', 104, '#fff'], ['AT HOME.', 104, '#fff'], ['WHITE AWAY.', 104, 'accent']],
    sub: 'All four games, December 4 and 5',
  },
  // 12/3: Giants Legacy Blue and the GIANTS wordmark helmet vs. the 49ers.
  'giants-legacy-blue-49ers': {
    base: '#0b2265', deep: '#04102f', accent: '#d9a3ab',
    logo: 'assets/logos-hires/teams/nfl-new-york-giants.png',
    disc: true, logoHeight: 260,
    eyebrow: 'NEW YORK GIANTS',
    lines: [['LEGACY', 120, '#fff'], ['BLUE.', 120, 'accent']],
    sub: 'Sunday vs. the 49ers, wordmark helmet',
  },
  // 12/3: Broncos patch and JC field insignia for Jamar Cain.
  'broncos-jamar-cain-patch': {
    base: '#0a2343', deep: '#03101f', accent: '#fb4f14',
    logo: 'assets/logos-hires/teams/nfl-denver-broncos.png',
    disc: true, logoHeight: 240,
    eyebrow: 'DENVER BRONCOS',
    lines: [['A PATCH', 104, '#fff'], ['FOR', 104, '#fff'], ['JAMAR CAIN.', 92, 'accent']],
    sub: 'Sunday vs. Miami, with JC on the field',
  },
  // 12/2: Steelers 1933 throwback on Sunday Night Football.
  'steelers-1933-throwback': {
    base: '#2a2a2a', deep: '#0b0b0b', accent: '#ffb612',
    logo: 'assets/logos-hires/teams/nfl-pittsburgh-steelers.png',
    disc: true, logoHeight: 300,
    eyebrow: 'PITTSBURGH STEELERS',
    lines: [['1933', 132, '#fff'], ['THROWBACK.', 92, 'accent']],
    sub: 'Sunday night vs. Houston',
  },
  // 12/2: Seahawks royal blue throwback on Monday Night Football.
  'seahawks-royal-throwback': {
    base: '#1a4d9e', deep: '#08214d', accent: '#69be28',
    logo: 'assets/logos-hires/teams/nfl-seattle-seahawks.png',
    disc: true, logoHeight: 220,
    eyebrow: 'SEATTLE SEAHAWKS',
    lines: [['ROYAL', 112, '#fff'], ['BLUE IS', 112, '#fff'], ['BACK.', 112, 'accent']],
    sub: 'Monday night vs. Dallas',
  },
  // 12/3: Montréal Victoire add gold for the Walter Cup title defense. No
  // Victoire logo in the repo, so the PWHL league mark (wide) sits on the disc.
  'victoire-gold-jersey': {
    base: '#6b1d3a', deep: '#2b0a18', accent: '#d8b45a',
    logo: 'public/logos/leagues/pwhl.png',
    disc: true, logoWidth: 340,
    eyebrow: 'MONTRÉAL VICTOIRE',
    lines: [['GOLD FOR', 104, '#fff'], ['THE', 104, '#fff'], ['CHAMPS.', 104, 'accent']],
    sub: 'Every December and January game',
  },
};

// Release PNGs that are dark art on an opaque white field: alpha from darkness, filled white.
async function white(file, width) {
  const trimmed = await sharp(file).flatten({ background: '#ffffff' }).trim().resize({ width }).png().toBuffer();
  const { width: w, height: h } = await sharp(trimmed).metadata();
  const alpha = await sharp(trimmed).greyscale().negate().linear(1.6, -60).toColourspace('b-w').raw().toBuffer();
  return sharp({ create: { width: w, height: h, channels: 3, background: '#ffffff' } })
    .joinChannel(alpha, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer();
}

async function build(key, c) {
  const logo = c.tintWhite
    ? await white(c.logo, c.logoWidth)
    : await sharp(c.logo).trim().resize(c.logoWidth ? { width: c.logoWidth } : { height: c.logoHeight, fit: 'inside' }).png().toBuffer();
  const lm = await sharp(logo).metadata();
  const lockup = await sharp(LOCKUP).resize({ width: 330 }).png().toBuffer();
  const LX = 400, LY = H / 2;
  const TX = 830;
  const color = (v) => (v === 'accent' ? c.accent : v);
  // Lines stack from y=355 down; each line's step is its font size minus a little.
  let y = 215 + 10;
  const lineSvg = c.lines.map(([t, size, fill]) => {
    y += size + 16;
    return `<text x="${TX - 6}" y="${y}" font-family="${F}" font-size="${size}" font-weight="800" fill="${color(fill)}" letter-spacing="-4">${t}</text>`;
  }).join('\n  ');
  const ruleY = y + 47;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><radialGradient id="g" cx="0.27" cy="0.5" r="0.8">
    <stop offset="0" stop-color="${c.base}"/><stop offset="1" stop-color="${c.deep}"/>
  </radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  ${c.disc ? `<circle cx="${LX}" cy="${LY}" r="232" fill="#ffffff" opacity="0.06"/>
  <circle cx="${LX}" cy="${LY}" r="214" fill="#ffffff"/>` : ''}
  <rect x="${TX - 50}" y="140" width="3" height="720" fill="${c.accent}" opacity="0.45"/>
  <text x="${TX}" y="215" font-family="${F}" font-size="34" font-weight="800" fill="${c.accent}" letter-spacing="6">${c.eyebrow}</text>
  ${lineSvg}
  <rect x="${TX}" y="${ruleY}" width="120" height="8" fill="#ffffff"/>
  <text x="${TX}" y="${ruleY + 68}" font-family="${F}" font-size="34" font-weight="600" fill="#ffffff">${c.sub}</text>
</svg>`;
  await mkdir(OUT, { recursive: true });
  const file = `${OUT}/${key}-cover.jpg`;
  const info = await sharp(Buffer.from(svg))
    .composite([
      { input: logo, left: Math.round(LX - lm.width / 2), top: Math.round(LY - lm.height / 2) },
      { input: lockup, left: TX, top: 790 },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(file);
  console.log(`wrote ${file} ${info.width}x${info.height} ${Math.round(info.size / 1024)}KB`);
}

const arg = process.argv[2];
const keys = arg === 'all' ? Object.keys(CONFIGS) : [arg];
for (const k of keys) {
  if (!CONFIGS[k]) {
    console.error(`unknown config "${k}". known: ${Object.keys(CONFIGS).join(', ')}, all`);
    process.exit(1);
  }
  await build(k, CONFIGS[k]);
}
