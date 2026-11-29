// Builds the project cover images for the Work section: one architecture schematic per project,
// drawn from the data below, so every card shares the same format, palette and layout.
//
//   Output:  images/work/<slug>-640.webp    640 x 336   (card, 1x)
//            images/work/<slug>-1280.webp  1280 x 672  (card, 2x)
//            images/work/<slug>-full.webp  1920 x 1008 (case view)
//
// Each project is a left-to-right flow of columns. Mark the part you delivered with `hi: true`.
// Run with:  npm install && npm run images

import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const OUT = 'images/work';
const W = 1200;
const H = 630;
const FULL_W = 1920;
const CARD_WIDTHS = [640, 1280];

const GREEN = '#4de450';
const PURPLE = '#a78bfa';
const SANS = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const MONO = "Consolas, 'IBM Plex Mono', 'Courier New', monospace";

export const PROJECTS = [
  {
    slug: 'tradingview', no: '01', cat: 'Trading platforms',
    stack: 'OAuth · Broker adapter · Market data · Orders',
    cols: [
      { h: 'BROKER', nodes: [{ t: 'Trading servers', s: 'accounts · orders' }, { t: 'Market data', s: 'quotes · symbols' }] },
      { h: 'INTEGRATION', nodes: [{ t: 'Broker adapter', s: 'OAuth', hi: true }] },
      { h: 'TRADINGVIEW', nodes: [{ t: 'Quotes', s: 'real time' }, { t: 'Symbols', s: 'instruments' }, { t: 'Orders', s: 'trade from charts' }] },
    ],
  },
  {
    slug: 'ctrader', no: '02', cat: 'Trading platforms',
    stack: 'cTrader Open API · OAuth2 · SSO · Reporting',
    cols: [
      { h: 'SPOTWARE', nodes: [{ t: 'cTrader Open API' }, { t: 'Manager API' }] },
      { h: 'INTEGRATION', nodes: [{ t: 'cTrader bridge', s: 'integration services', hi: true }] },
      { h: 'BROKER', nodes: [{ t: 'SSO · OAuth2', s: 'in-app sign-in' }, { t: 'In-app actions' }, { t: 'Reporting servers' }] },
    ],
  },
  {
    slug: 'metatrader', no: '03', cat: 'Trading platforms',
    stack: 'MT4 / MT5 Manager API · TCP · Analytics',
    cols: [
      { h: 'METAQUOTES', nodes: [{ t: 'MT4 servers', s: 'Manager API' }, { t: 'MT5 servers', s: 'Manager API' }] },
      { h: 'INTEGRATION', nodes: [{ t: 'Integration services', s: 'TCP · Manager API', hi: true }] },
      { h: 'PLATFORM', nodes: [{ t: 'Analytics' }, { t: 'Accounts' }, { t: 'Reporting' }] },
    ],
  },
  {
    slug: 'salesforce', no: '04', cat: 'CRM & portals',
    stack: 'Salesforce · .NET microservices · API bridge',
    cols: [
      { h: 'BROKER SYSTEMS', nodes: [{ t: 'Client area' }, { t: 'Trading accounts' }, { t: 'Back office' }] },
      { h: 'API BRIDGE', nodes: [{ t: '.NET microservices', s: 'API bridge', hi: true }] },
      { h: 'CRM', nodes: [{ t: 'Salesforce CRM' }] },
    ],
  },
  {
    slug: 'partners-portal', no: '05', cat: 'CRM & portals',
    stack: 'Partner / IB platform · Reporting · Dashboards',
    cols: [
      { h: 'DATA', nodes: [{ t: 'Trading platforms' }, { t: 'CRM' }, { t: 'Payments' }] },
      { h: 'BACKEND', nodes: [{ t: 'Partners portal', s: 'affiliate backend', hi: true }] },
      { h: 'PARTNERS', nodes: [{ t: 'Client statistics' }, { t: 'Commission reports' }, { t: 'Campaign tools' }] },
    ],
  },
  {
    slug: 'client-area', no: '06', cat: 'CRM & portals',
    stack: 'Client portal · Trading accounts · PSPs · Dashboards',
    cols: [
      { h: 'CLIENTS', nodes: [{ t: 'Client area', s: 'web' }] },
      { h: 'SERVICES', nodes: [{ t: 'Client services', s: '.NET microservices', hi: true }] },
      { h: 'INTEGRATIONS', nodes: [{ t: 'Trading accounts', s: 'MT4 · MT5 · cTrader' }, { t: 'Payment providers', s: 'PSPs' }, { t: 'Dashboards', s: 'analytics' }] },
    ],
  },
  {
    slug: 'ic-social', no: '07', cat: 'Mobile',
    stack: 'iOS · Android · Azure · Social trading',
    cols: [
      { h: 'APPS', nodes: [{ t: 'iOS app' }, { t: 'Android app' }] },
      { h: 'PLATFORM', nodes: [{ t: 'Social trading', s: 'Azure', hi: true }] },
      { h: 'FEATURES', nodes: [{ t: 'Trade execution' }, { t: 'Copy trading', s: 'follow experts' }, { t: 'Messaging', s: 'trader community' }] },
    ],
  },
  {
    slug: 'crypto-stream', no: '08', cat: 'Cloud & data',
    stack: '.NET · gRPC · Bidirectional streaming · CoinGecko API',
    cols: [
      { h: 'MARKET DATA', nodes: [{ t: 'CoinGecko API', s: 'crypto prices' }] },
      { h: 'SERVICE', nodes: [{ t: 'gRPC quote service', s: '.NET', hi: true }] },
      { h: 'STREAMS', nodes: [{ t: 'Server streaming', s: 'live prices' }, { t: 'Bidirectional', s: 'subscriptions' }, { t: 'Clients', s: 'per-symbol feeds' }] },
    ],
  },
  {
    slug: 'vps-bridge', no: '09', cat: 'Cloud & data',
    stack: 'Amazon SQS · Hangfire · .NET · Analytics',
    cols: [
      { h: 'BROKER', nodes: [{ t: 'Broker platform' }] },
      { h: 'QUEUE', nodes: [{ t: 'Amazon SQS' }] },
      { h: 'BRIDGE', nodes: [{ t: 'VPS bridge', s: 'Hangfire jobs', hi: true }] },
      { h: 'OUTPUT', nodes: [{ t: 'Forex VPS', s: 'integration' }, { t: 'Analytics' }] },
    ],
  },
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r1 = (n) => Math.round(n * 10) / 10;

function brackets(x, y, w, h) {
  const o = 10, L = 18;
  const x0 = x - o, y0 = y - o, x1 = x + w + o, y1 = y + h + o;
  return `<path d="M${x0} ${y0 + L}V${y0}H${x0 + L}M${x1 - L} ${y0}H${x1}V${y0 + L}M${x1} ${y1 - L}V${y1}H${x1 - L}M${x0 + L} ${y1}H${x0}V${y1 - L}" fill="none" stroke="${PURPLE}" stroke-width="2"/>`;
}

function render(p) {
  const X0 = 60, X1 = 1140;
  const n = p.cols.length;
  const gap = n >= 4 ? 70 : 110;
  const colW = (X1 - X0 - gap * (n - 1)) / n;
  const HEAD_Y = 160, MID = 384, NODE_H = 76, HI_H = 112, VGAP = 18;
  const body = [];
  const anchors = [];

  p.cols.forEach((col, i) => {
    const x = r1(X0 + i * (colW + gap));
    body.push(`<text x="${x}" y="${HEAD_Y}" font-family="${MONO}" font-size="15" fill="#7a7a7a" letter-spacing="2.4">${esc(col.h)}</text>`);
    body.push(`<line x1="${x}" y1="${HEAD_Y + 16}" x2="${r1(x + colW)}" y2="${HEAD_Y + 16}" stroke="#fff" stroke-opacity=".14"/>`);

    const heights = col.nodes.map((nd) => (nd.hi && col.nodes.length === 1 ? HI_H : NODE_H));
    const total = heights.reduce((a, b) => a + b, 0) + VGAP * (col.nodes.length - 1);
    let y = MID - total / 2;
    anchors[i] = [];

    col.nodes.forEach((nd, k) => {
      const h = heights[k];
      const w = r1(colW);
      anchors[i].push({ l: x, r: r1(x + colW), y: r1(y + h / 2) });

      if (nd.hi) {
        body.push(brackets(x, y, w, h));
        body.push(`<text x="${x - 10}" y="${r1(y - 22)}" font-family="${MONO}" font-size="13" fill="${PURPLE}" letter-spacing="2.4">DELIVERED</text>`);
      }
      body.push(nd.hi
        ? `<rect x="${x}" y="${r1(y)}" width="${w}" height="${h}" fill="${GREEN}"/>`
        : `<rect x="${x}" y="${r1(y)}" width="${w}" height="${h}" fill="#0e0e0e" stroke="#fff" stroke-opacity=".34" stroke-width="1.5"/>`);

      const fs = Math.min(24, Math.floor((colW - 44) / (nd.t.length * 0.56)));
      const ty = nd.s ? y + h / 2 - 3 : y + h / 2 + fs * 0.36;
      body.push(`<text x="${x + 22}" y="${r1(ty)}" font-family="${SANS}" font-size="${fs}" font-weight="600" fill="${nd.hi ? '#000' : '#ececec'}">${esc(nd.t)}</text>`);
      if (nd.s) {
        body.push(`<text x="${x + 22}" y="${r1(y + h / 2 + 24)}" font-family="${MONO}" font-size="14" fill="${nd.hi ? '#1d5a20' : '#858585'}" letter-spacing="1.2">${esc(nd.s.toUpperCase())}</text>`);
      }
      y += h + VGAP;
    });
  });

  // orthogonal connectors through a vertical bus between each pair of columns
  for (let i = 0; i < n - 1; i++) {
    const A = anchors[i], B = anchors[i + 1];
    const bus = r1(X0 + i * (colW + gap) + colW + gap / 2);
    const ys = [...A, ...B].map((a) => a.y);
    const y0 = Math.min(...ys), y1 = Math.max(...ys);
    const line = 'stroke="#fff" stroke-opacity=".42" stroke-width="1.5"';
    if (y1 > y0) body.push(`<line x1="${bus}" y1="${y0}" x2="${bus}" y2="${y1}" ${line}/>`);
    A.forEach((a) => {
      body.push(`<line x1="${a.r}" y1="${a.y}" x2="${bus}" y2="${a.y}" ${line}/>`);
      body.push(`<rect x="${a.r - 4}" y="${a.y - 4}" width="8" height="8" fill="#0a0a0a" stroke="#fff" stroke-opacity=".7"/>`);
      body.push(`<circle cx="${bus}" cy="${a.y}" r="3.5" fill="#fff"/>`);
    });
    B.forEach((b) => {
      body.push(`<line x1="${bus}" y1="${b.y}" x2="${b.l - 10}" y2="${b.y}" ${line}/>`);
      body.push(`<path d="M${b.l - 11} ${b.y - 6}L${b.l - 1} ${b.y}L${b.l - 11} ${b.y + 6}Z" fill="#cfcfcf"/>`);
      body.push(`<circle cx="${bus}" cy="${b.y}" r="3.5" fill="#fff"/>`);
    });
  }

  const marks = [];
  for (let x = 120; x < W; x += 120) {
    for (let y = 270; y < H - 60; y += 120) marks.push(`M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<pattern id="g" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#fff" stroke-opacity=".035"/></pattern>
<radialGradient id="v" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="#0a0a0a"/>
<rect width="${W}" height="${H}" fill="url(#g)"/>
<path d="${marks.join('')}" stroke="#fff" stroke-opacity=".16" fill="none"/>
<rect width="${W}" height="${H}" fill="url(#v)"/>
<text x="60" y="74" font-family="${MONO}" font-size="16" fill="#fff" letter-spacing="3">CASE ${esc(p.no)}</text>
<text x="172" y="74" font-family="${MONO}" font-size="16" fill="#8a8a8a" letter-spacing="3">/ ${esc(p.cat.toUpperCase())}</text>
<text x="1140" y="74" text-anchor="end" font-family="${MONO}" font-size="16" fill="#5c5c5c" letter-spacing="3">SYSTEM ARCHITECTURE</text>
<line x1="60" y1="98" x2="1140" y2="98" stroke="#fff" stroke-opacity=".12"/>
${body.join('\n')}
<line x1="60" y1="576" x2="1140" y2="576" stroke="#fff" stroke-opacity=".12"/>
<text x="60" y="608" font-family="${MONO}" font-size="15" fill="#7a7a7a" letter-spacing="1.6">${esc(p.stack.toUpperCase())}</text>
<rect x="1110" y="596" width="12" height="12" fill="${GREEN}"/><rect x="1128" y="596" width="12" height="12" fill="${PURPLE}"/>
</svg>`;
}

await mkdir(OUT, { recursive: true });

for (const p of PROJECTS) {
  const svg = Buffer.from(render(p));
  const full = await sharp(svg, { density: (72 * FULL_W) / W }).resize(FULL_W).png().toBuffer();

  await sharp(full).webp({ quality: 86, effort: 6 }).toFile(join(OUT, `${p.slug}-full.webp`));
  for (const width of CARD_WIDTHS) {
    await sharp(full)
      .resize(width, Math.round((width * H) / W))
      .webp({ quality: 84, effort: 6 })
      .toFile(join(OUT, `${p.slug}-${width}.webp`));
  }
  console.log(`${p.no} ${p.slug}`);
}
