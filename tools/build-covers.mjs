// Builds the project cover images for the Work section: one plain architecture diagram per
// project, drawn the way engineers sketch them (boxes, arrows, boundaries, a legend), with
// each project's real shape: sequence, components, layers, sync, web stack, queue and so on.
//
//   Output:  images/work/<slug>-640.webp    640 x 336   (card, 1x)
//            images/work/<slug>-1280.webp  1280 x 672  (card, 2x)
//            images/work/<slug>-full.webp  1920 x 1008 (case view)
//
// Components Andreas delivered are drawn "in scope" (bright outline); everything else is external.
// Run with:  npm install && npm run images

import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const OUT = 'images/work';
const W = 1200;
const H = 630;
const FULL_W = 1920;
const CARD_WIDTHS = [640, 1280];

const SANS = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const C = {
  bg: '#0c0c0c',
  node: '#111111', nodeScope: '#181818',
  border: '#3c3c3c', borderScope: '#d4d4d4',
  group: '#383838', groupLabel: '#7d7d7d',
  text: '#e8e8e8', sub: '#8c8c8c',
  edge: '#787878', head: '#9a9a9a', label: '#9c9c9c',
};

export const PROJECTS = [
  { slug: 'tio-app', no: '00' },
  { slug: 'tradingview', no: '01' },
  { slug: 'aws-governance', no: '02' },
  { slug: 'ctrader', no: '02' },
  { slug: 'metatrader', no: '03' },
  { slug: 'salesforce', no: '04' },
  { slug: 'partners-portal', no: '05' },
  { slug: 'client-area', no: '06' },
  { slug: 'ic-social', no: '07' },
  { slug: 'crypto-stream', no: '08' },
  { slug: 'vps-bridge', no: '09' },
];

/* ---------------------------------------------------------------- primitives */

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r1 = (n) => Math.round(n * 10) / 10;

function text(x, y, s, o = {}) {
  const a = [`x="${r1(x)}"`, `y="${r1(y)}"`, `font-family="${SANS}"`, `font-size="${o.size || 19}"`, `fill="${o.fill || C.text}"`];
  if (o.weight) a.push(`font-weight="${o.weight}"`);
  if (o.anchor) a.push(`text-anchor="${o.anchor}"`);
  return `<text ${a.join(' ')}>${esc(s)}</text>`;
}

function labelBlock(cx, cy, title, sub, size = 19) {
  return sub
    ? text(cx, cy - 2, title, { size, weight: 600, anchor: 'middle' }) + text(cx, cy + 20, sub, { size: 14, fill: C.sub, anchor: 'middle' })
    : text(cx, cy + size * 0.35, title, { size, weight: 600, anchor: 'middle' });
}

const shapeStyle = (scope) => `fill="${scope ? C.nodeScope : C.node}" stroke="${scope ? C.borderScope : C.border}" stroke-width="${scope ? 1.6 : 1.4}"`;

function node(x, y, w, h, title, sub, o = {}) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" ${shapeStyle(o.scope)}/>` + labelBlock(x + w / 2, y + h / 2, title, sub, o.size);
}

function database(x, y, w, h, title, sub, o = {}) {
  const ry = 10;
  return `<path d="M${x} ${y + ry}A${w / 2} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${w / 2} ${ry} 0 0 1 ${x} ${y + h - ry}Z" ${shapeStyle(o.scope)}/>` +
    `<path d="M${x} ${y + ry}A${w / 2} ${ry} 0 0 0 ${x + w} ${y + ry}" fill="none" stroke="${o.scope ? C.borderScope : C.border}" stroke-width="${o.scope ? 1.6 : 1.4}"/>` +
    labelBlock(x + w / 2, y + h / 2 + 6, title, sub, o.size);
}

function queue(x, y, w, h, title, o = {}) {
  const slots = [];
  for (let i = 0; i < 6; i++) slots.push(`<rect x="${x + w / 2 - 47 + i * 16}" y="${y + h - 24}" width="10" height="10" rx="2" fill="none" stroke="#5a5a5a"/>`);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" ${shapeStyle(o.scope)}/>` +
    text(x + w / 2, y + h / 2 - 6, title, { size: 19, weight: 600, anchor: 'middle' }) + slots.join('');
}

function group(x, y, w, h, label) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="none" stroke="${C.group}" stroke-width="1.2" stroke-dasharray="6 5"/>` +
    text(x + 16, y + 26, label, { size: 13, fill: C.groupLabel });
}

function head(x1, y1, x2, y2) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = 9, Wd = 4.5;
  const bx = x2 - Math.cos(a) * L, by = y2 - Math.sin(a) * L;
  const px = -Math.sin(a) * Wd, py = Math.cos(a) * Wd;
  return { base: [bx, by], svg: `<path d="M${r1(x2)} ${r1(y2)}L${r1(bx + px)} ${r1(by + py)}L${r1(bx - px)} ${r1(by - py)}Z" fill="${C.head}"/>` };
}

// pts: [[x, y], ...]; arrowhead at the end (and the start when o.both)
function edge(pts, o = {}) {
  const p = pts.map((q) => [...q]);
  const n = p.length;
  const end = head(p[n - 2][0], p[n - 2][1], p[n - 1][0], p[n - 1][1]);
  p[n - 1] = end.base;
  let start = '';
  if (o.both) {
    const s = head(p[1][0], p[1][1], p[0][0], p[0][1]);
    p[0] = s.base;
    start = s.svg;
  }
  const dash = o.dashed ? ' stroke-dasharray="6 5"' : '';
  let out = `<polyline points="${p.map((q) => q.map(r1).join(',')).join(' ')}" fill="none" stroke="${C.edge}" stroke-width="1.4"${dash}/>` + end.svg + start;
  if (o.label) out += text(o.at[0], o.at[1], o.label, { size: 13, fill: C.label, anchor: o.anchor || 'middle' });
  return out;
}

function legend() {
  return `<rect x="70" y="580" width="26" height="16" rx="4" ${shapeStyle(true)}/>` + text(106, 593, 'In scope', { size: 14, fill: C.sub }) +
    `<rect x="200" y="580" width="26" height="16" rx="4" ${shapeStyle(false)}/>` + text(236, 593, 'External', { size: 14, fill: C.sub });
}

const page = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${C.bg}"/>
${body}
${legend()}
</svg>`;

/* ---------------------------------------------------------------- one diagram per project */

const DIAGRAMS = {
  // Multi-account governance: one management account, guardrails, and security, network and workload OUs
  'aws-governance'() {
    const ou = (x, label, nodes) => [
      group(x, 196, 330, 340, label),
      ...nodes.map(([t, s], i) => node(x + 25, 240 + i * 94, 280, 66, t, s, { scope: true, size: 18 })),
    ];
    return [
      group(40, 24, 1120, 530, 'AWS Organizations'),
      node(450, 56, 300, 66, 'Management account', 'Control Tower · SCP guardrails', { scope: true }),
      edge([[600, 122], [600, 160], [245, 160], [245, 196]], { label: 'Guardrails', at: [430, 152] }),
      edge([[600, 122], [600, 196]]),
      edge([[600, 160], [955, 160], [955, 196]]),
      ...ou(80, 'Security OU', [['Log archive', 'Central CloudTrail'], ['Security tooling', 'GuardDuty · Security Hub'], ['SIEM / SOAR', 'Automated response']]),
      ...ou(435, 'Network OU', [['ZTNA', 'Identity-aware access'], ['Inspection layer', 'Network Firewall · WAF'], ['Transit Gateway', 'Segmented VPCs']]),
      ...ou(790, 'Workloads OU', [['Production', 'Serverless · Lambda'], ['Non-production', 'Isolated accounts'], ['Performance', 'CloudWatch · X-Ray']]),
      edge([[740, 461], [777, 461], [777, 273], [815, 273]]),
    ].join('\n');
  },

  // Mobile trading app: two native apps, a mobile API and the services behind it
  'tio-app'() {
    return [
      node(60, 170, 190, 64, 'iOS app'),
      node(60, 330, 190, 64, 'Android app'),
      group(310, 80, 570, 450, 'Cloud platform'),
      node(340, 250, 200, 80, 'Mobile API', 'Gateway', { scope: true }),
      node(610, 130, 240, 64, 'Trading service', null, { scope: true }),
      node(610, 258, 240, 64, 'Accounts & KYC', null, { scope: true }),
      node(610, 386, 240, 64, 'Loyalty & offers', null, { scope: true }),
      edge([[250, 202], [295, 202], [295, 270], [340, 270]], { label: 'HTTPS', at: [295, 190] }),
      edge([[250, 362], [295, 362], [295, 310], [340, 310]]),
      edge([[540, 290], [575, 290], [575, 162], [610, 162]]),
      edge([[540, 290], [610, 290]]),
      edge([[540, 290], [575, 290], [575, 418], [610, 418]]),
      node(930, 130, 210, 64, 'MT4 / MT5', 'Cloud trading servers'),
      node(930, 258, 210, 64, 'Payment providers'),
      edge([[850, 162], [930, 162]]),
      edge([[850, 290], [930, 290]]),
    ].join('\n');
  },

  // UML-style sequence: connecting TradingView to the broker and trading from the chart
  tradingview() {
    const cols = [['Trader', 175], ['TradingView', 465], ['Broker adapter', 755, true], ['Trading server', 1030]];
    const out = [];
    cols.forEach(([name, x]) => out.push(`<line x1="${x}" y1="106" x2="${x}" y2="552" stroke="#2f2f2f" stroke-width="1.2" stroke-dasharray="5 6"/>`));
    cols.forEach(([name, x, scope]) => out.push(node(x - 105, 52, 210, 54, name, null, { scope })));
    out.push(`<rect x="747" y="150" width="16" height="392" rx="2" fill="${C.nodeScope}" stroke="${C.borderScope}" stroke-width="1.2"/>`);
    const msgs = [
      [0, 1, 'Connect broker account'], [1, 2, 'OAuth 2.0 authorize'], [2, 1, 'Access token', true], [2, 1, 'Quotes & symbols'],
      [1, 2, 'Place order'], [2, 3, 'Execute order'], [3, 2, 'Execution report', true], [2, 1, 'Order update', true],
    ];
    msgs.forEach(([a, b, label, dashed], i) => {
      const y = 170 + i * 52;
      const dir = Math.sign(cols[b][1] - cols[a][1]);
      const fx = cols[a][1] + (a === 2 ? dir * 8 : 0);
      const tx = cols[b][1] - (b === 2 ? dir * 8 : 0);
      out.push(edge([[fx, y], [tx, y]], { dashed, label, at: [(fx + tx) / 2, y - 8] }));
    });
    return out.join('\n');
  },

  // Components: the broker's cTrader services between Spotware and the trader
  ctrader() {
    return [
      group(60, 110, 300, 330, 'Spotware'),
      node(85, 150, 250, 250, 'cTrader server', 'Open API · Manager API'),
      group(430, 110, 340, 440, 'Broker infrastructure'),
      node(455, 164, 290, 72, 'cTrader bridge', 'Integration services', { scope: true }),
      node(455, 294, 290, 72, 'Reporting server', null, { scope: true }),
      node(455, 430, 290, 72, 'SSO / OAuth 2.0', null, { scope: true }),
      node(840, 164, 300, 72, 'cTrader apps', 'Web · desktop · mobile'),
      node(840, 430, 300, 72, 'Client area'),
      edge([[455, 200], [335, 200]], { label: 'Open API', at: [395, 192] }),
      edge([[455, 330], [335, 330]], { label: 'Manager API', at: [395, 322] }),
      edge([[840, 182], [745, 182]], { label: 'In-app actions', at: [792, 174] }),
      edge([[745, 450], [810, 450], [810, 224], [840, 224]], { label: 'SSO', at: [818, 340], anchor: 'start' }),
      edge([[840, 484], [745, 484]], { label: 'Sign in', at: [792, 476] }),
    ].join('\n');
  },

  // Top-down: MetaTrader servers, the integration layer, and what consumes it
  metatrader() {
    return [
      group(230, 30, 740, 140, 'MetaQuotes'),
      node(270, 78, 300, 64, 'MT4 server'),
      node(630, 78, 300, 64, 'MT5 server'),
      group(230, 214, 740, 160, 'Broker infrastructure'),
      node(270, 262, 300, 72, 'Integration services', 'AWS Lambda · CQRS', { scope: true }),
      node(630, 262, 300, 72, 'Analytics', 'Trading data', { scope: true }),
      edge([[420, 142], [420, 262]], { label: 'Manager API', at: [410, 206], anchor: 'end' }),
      edge([[780, 142], [780, 196], [520, 196], [520, 262]]),
      edge([[570, 298], [630, 298]]),
      node(130, 444, 260, 64, 'Client area'),
      node(470, 444, 260, 64, 'Back office'),
      node(810, 444, 260, 64, 'Reporting'),
      edge([[380, 334], [380, 404], [260, 404], [260, 444]]),
      edge([[460, 334], [460, 404], [600, 404], [600, 444]]),
      edge([[860, 334], [860, 404], [940, 404], [940, 444]]),
    ].join('\n');
  },

  // Broker systems feed change events through one bridge into the Salesforce ecosystem
  salesforce() {
    return [
      group(60, 80, 700, 440, 'Broker infrastructure'),
      node(90, 140, 250, 64, 'Client area'),
      node(90, 262, 250, 64, 'Trading platforms'),
      node(90, 384, 250, 64, 'Back office'),
      node(470, 242, 260, 104, 'Integration bridge', 'ETL / CDC · .NET', { scope: true }),
      edge([[340, 172], [400, 172], [400, 270], [470, 270]]),
      edge([[340, 294], [470, 294]], { label: 'CDC events', at: [415, 286] }),
      edge([[340, 416], [400, 416], [400, 318], [470, 318]]),
      group(860, 110, 280, 380, 'Salesforce'),
      node(885, 160, 230, 64, 'Service Cloud'),
      node(885, 268, 230, 64, 'Marketing Cloud'),
      node(885, 376, 230, 64, 'Slack · Agentforce'),
      edge([[730, 270], [800, 270], [800, 192], [885, 192]]),
      edge([[730, 300], [885, 300]], { label: 'REST API', at: [808, 292] }),
      edge([[730, 330], [800, 330], [800, 408], [885, 408]]),
    ].join('\n');
  },

  // Web stack: partners use the portal; data comes in from the broker's systems
  'partners-portal'() {
    return [
      node(60, 268, 170, 64, 'Partners', 'IBs & affiliates'),
      group(290, 90, 530, 430, 'Broker infrastructure'),
      node(330, 150, 240, 72, 'Partners portal', 'Web app', { scope: true }),
      node(330, 290, 240, 72, 'Portal API', '.NET', { scope: true }),
      database(620, 290, 170, 86, 'Reporting DB', null, { scope: true }),
      edge([[230, 300], [285, 300], [285, 186], [330, 186]], { label: 'HTTPS', at: [258, 292] }),
      edge([[450, 222], [450, 290]], { label: 'REST', at: [460, 262], anchor: 'start' }),
      edge([[570, 333], [620, 333]]),
      node(900, 150, 240, 64, 'Trading platforms'),
      node(900, 280, 240, 64, 'CRM'),
      node(900, 410, 240, 64, 'Payments'),
      edge([[900, 182], [850, 182], [850, 305], [790, 305]], { label: 'Data feeds', at: [858, 250], anchor: 'start' }),
      edge([[900, 312], [870, 312], [870, 333], [790, 333]]),
      edge([[900, 442], [850, 442], [850, 361], [790, 361]]),
    ].join('\n');
  },

  // Microservices: one client area fanning out to the services behind it
  'client-area'() {
    return [
      node(480, 36, 240, 60, 'Clients', 'Web & mobile'),
      group(150, 118, 900, 304, 'Broker infrastructure'),
      node(480, 150, 240, 64, 'Client area', 'Containerised .NET', { scope: true }),
      node(200, 320, 240, 64, 'Accounts service', null, { scope: true }),
      node(480, 320, 240, 64, 'Payments service', null, { scope: true }),
      node(760, 320, 240, 64, 'KYC service', null, { scope: true }),
      edge([[600, 96], [600, 150]], { label: 'HTTPS', at: [610, 128], anchor: 'start' }),
      edge([[600, 214], [600, 270], [320, 270], [320, 320]]),
      edge([[600, 214], [600, 320]]),
      edge([[600, 214], [600, 270], [880, 270], [880, 320]]),
      node(200, 470, 240, 64, 'MT4 / MT5 / cTrader'),
      node(480, 470, 240, 64, 'Payment providers', 'PSPs'),
      node(760, 470, 240, 64, 'Sumsub', 'Identity verification'),
      edge([[320, 384], [320, 470]], { label: 'Platform APIs', at: [330, 432], anchor: 'start' }),
      edge([[600, 384], [600, 470]], { label: 'REST', at: [610, 432], anchor: 'start' }),
      edge([[880, 384], [880, 470]], { label: 'REST', at: [890, 432], anchor: 'start' }),
    ].join('\n');
  },

  // Mobile: two apps, the social trading platform on Azure, and the broker's accounts
  'ic-social'() {
    return [
      node(60, 170, 200, 64, 'iOS app'),
      node(60, 330, 200, 64, 'Android app'),
      group(330, 90, 520, 420, 'Azure'),
      node(360, 210, 240, 72, 'Social trading API', '.NET', { scope: true }),
      node(360, 360, 240, 72, 'Copy trading engine', null, { scope: true }),
      node(650, 210, 170, 72, 'Notifications', 'Push', { scope: true }),
      database(660, 352, 160, 90, 'Social DB', null, { scope: true }),
      edge([[260, 202], [300, 202], [300, 236], [360, 236]], { label: 'HTTPS', at: [300, 190] }),
      edge([[260, 362], [300, 362], [300, 262], [360, 262]]),
      edge([[480, 282], [480, 360]], { label: 'Copy requests', at: [490, 326], anchor: 'start' }),
      edge([[600, 246], [650, 246]]),
      edge([[600, 396], [660, 396]]),
      node(920, 280, 220, 72, 'Trading accounts', 'Broker'),
      edge([[480, 432], [480, 476], [880, 476], [880, 316], [920, 316]], { label: 'Orders', at: [700, 468] }),
    ].join('\n');
  },

  // Streaming: prices polled from CoinGecko and pushed to clients over gRPC
  'crypto-stream'() {
    return [
      node(60, 262, 220, 72, 'CoinGecko API', 'REST'),
      group(340, 150, 470, 300, '.NET service'),
      node(370, 262, 180, 72, 'Price poller', null, { scope: true }),
      node(600, 262, 180, 72, 'gRPC server', null, { scope: true }),
      edge([[280, 298], [370, 298]], { label: 'Prices', at: [325, 290] }),
      edge([[550, 298], [600, 298]]),
      node(900, 170, 240, 64, 'Dashboard client'),
      node(900, 390, 240, 64, 'Trading client'),
      edge([[780, 282], [840, 282], [840, 202], [900, 202]], { label: 'Server stream', at: [848, 250], anchor: 'start' }),
      edge([[780, 314], [840, 314], [840, 422], [900, 422]], { both: true, label: 'Bidirectional stream', at: [848, 372], anchor: 'start' }),
    ].join('\n');
  },

  // IC VPS: queued provisioning onto Azure and Equinix NY bare metal (hybrid)
  'vps-bridge'() {
    return [
      node(60, 266, 200, 64, 'Broker platform'),
      group(300, 140, 430, 340, 'AWS'),
      queue(330, 262, 170, 72, 'Amazon SQS'),
      node(330, 398, 170, 52, 'Dead-letter queue', null, { size: 17 }),
      node(540, 262, 170, 72, 'Provisioning', 'Microservices', { scope: true }),
      edge([[260, 298], [330, 298]], { label: 'Requests', at: [295, 290] }),
      edge([[500, 298], [540, 298]]),
      edge([[415, 334], [415, 398]], { dashed: true, label: 'Failed', at: [425, 372], anchor: 'start' }),
      group(790, 100, 350, 160, 'Azure'),
      node(815, 152, 300, 72, 'VPS instances', '10K+ auto-provisioned'),
      group(790, 320, 350, 160, 'Equinix NY'),
      node(815, 372, 300, 72, 'Bare-metal servers', 'Co-located, low latency'),
      edge([[710, 286], [750, 286], [750, 188], [815, 188]]),
      edge([[710, 310], [750, 310], [750, 408], [815, 408]]),
    ].join('\n');
  },
};

/* ---------------------------------------------------------------- build */

await mkdir(OUT, { recursive: true });

for (const p of PROJECTS) {
  const svg = Buffer.from(page(DIAGRAMS[p.slug]()));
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
