# Andreas Papageorgiou: personal site

Static site (a one-page profile plus case-study pages), published with GitHub Pages at <https://andreas-papageorgiou.com/> (custom domain on the `port` repository).
Hand-written HTML, CSS and a little vanilla JavaScript: no framework, no build step, no third-party requests.

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | The home page: profile, experience, selected work and contact |
| `work/<slug>/index.html` | Case studies, one folder per URL (`/work/<slug>/`); root-absolute paths, like `404.html` |
| `404.html` | Not-found page (uses root-absolute paths, as the site is served from the domain root); `noindex` |
| `robots.txt`, `sitemap.xml` | Crawl rules and the sitemap for search engines; update `<lastmod>` in `sitemap.xml` (and `dateModified` in the JSON-LD) when the page content changes |
| `css/site.css` | All styles: monochrome palette, hairline grid, responsive layout |
| `css/case.css` | The case-study layout, on top of `site.css` |
| `js/boot.js` | One line in `<head>`: marks the page as scripted so content can fade in on scroll |
| `js/site.js` | Header, mobile menu, active-section nav, scroll reveal, Work filter and case view (vanilla JS) |
| `js/search.js`, `css/search.css` | Site search: the header button and a command palette (Ctrl/⌘+K or `/`) over sections, roles, cases, domains of expertise and repositories, indexed from the page itself |
| `fonts/` | Self-hosted Inter (variable) and IBM Plex Mono, Latin subset, WOFF2, with their OFL licences |
| `images/work/` | Generated project covers, do not edit by hand |
| `images/og-image.jpg`, `images/icons/`, `favicon.*` | Share image and icons |
| `images/og/` | Share images for the case studies: 1200 x 630 JPEGs of their diagrams |
| `tools/build-covers.mjs` | Draws the project covers from the data in the script |

## Design

- Black, white and greys. Two dark accents, green `#1f9d55` and purple `#7a4fd6`, are used sparingly: the hero glow, the current role, achievement hover lines, the Open source panel and the closing call to action. Section titles set one phrase in grey.
- Inter for text, IBM Plex Mono for labels and numbers; large, tight headings; 1px hairlines instead of shadows or rounded cards.
- Sections are numbered (`01 — Profile` … `07 — Contact`). The hero is typographic: the name rises into view above a single horizon line with a slow beam of light; the platforms strip is a thin carousel that pauses on hover.
- Copy is written in the third person ("Andreas builds…", "he delivered…").
- Motion is limited to these and fades on scroll, and is turned off for visitors who prefer reduced motion.

## Project covers: one plain diagram per project

Every project in **Work** is shown as a simple architecture diagram rather than a screenshot, so no client data, logins
or third-party pages are published. Each diagram has the project's real shape (a sequence diagram for TradingView, components
for cTrader, a queue pipeline for the VPS bridge and so on) and is drawn like an engineer's sketch: rounded boxes, labelled
arrows, dashed boundaries for AWS, Azure, Spotware, MetaQuotes and Salesforce, and an `In scope` / `External` legend.

- 1200:630 (1.905:1), the Open Graph ratio; WebP at `640w` and `1280w` for cards, plus `1920 x 1008` for the case view
- components Andreas delivered are drawn in scope (bright outline); everything else is external

To add or change a project:

1. Add its slug to `PROJECTS` in `tools/build-covers.mjs` and a drawing function to `DIAGRAMS`, using the `node`, `database`, `queue`, `group` and `edge` helpers (pass `{ scope: true }` for delivered components).
2. Run `npm install` once, then `npm run images`.
3. Copy an existing `work-card` block in `index.html`, change the slug, text, alt text, tags, link and `data-cat` (`platforms` for brokerage / trading integrations, `crm`, `mobile`, `cloud`), and update the counts on the filter buttons.

## Case studies

Four projects have their own page under `/work/<slug>/`, linked from their work card (or, for the Global Product Department,
from the Global Head of Engineering role): `mt4-mt5-integrations`, `entity-separation`, `tradingview-integration` and
`global-product-department`. Each follows the same order: Context, Challenge, Role and team, Key decisions and architecture
(with the project's diagram from `images/work/<slug>-full.webp`), Outcomes, Stack. They carry their own title, description,
canonical URL, Open Graph and Twitter tags and an `Article` + `BreadcrumbList` JSON-LD block.

- Write only what the site can stand behind: every statement and figure on these pages comes from the home page (Experience, Achievements, the work cards and their diagrams) or was confirmed by Andreas (the employer and role for each case, team sizes, what the 65% measured, the 2024–25 growth period; see PR #42). Add a figure, team size or date only when he has confirmed it.
- To add one: copy a folder in `work/`, change its text, metadata and diagram, update the previous / next links on its neighbours, add the URL to `sitemap.xml`, and link it from its work card with a `Read case study` link. The deploy copies the whole `work/` folder and stamps every page.
- Share image: `ffmpeg -i images/work/<diagram>-full.webp -vf scale=1200:630:flags=lanczos -q:v 3 images/og/<slug>.jpg`.

## Security

GitHub Pages cannot set HTTP headers, so the page carries its own policy:

- Content Security Policy (`<meta http-equiv>`): same-origin scripts, styles, images and fonts only; no inline script or style, no `eval`, no plugins, no form posts, no `<base>` tag.
- Referrer policy `strict-origin-when-cross-origin`; every external link uses `rel="noopener noreferrer"`.
- No third-party JavaScript, CDNs, fonts or trackers, and no JavaScript dependencies at all.
- The deploy workflow stamps the CSS and JS URLs with the commit (`?v=__BUILD__` in the source), so a new deploy is never paired with a cached old stylesheet.
- The footer shows which build is live, for example `Build 1a2b3c4d · 9 Dec 2026`: the deploy replaces `__BUILD__` with the short commit and `__BUILD_DATE__` / `__BUILD_DATE_TEXT__` with its commit date (UTC), and fails if any `__PLACEHOLDER__` is left in the staged HTML. A local preview shows the placeholders unreplaced.
- The deploy workflow pins actions to commit SHAs, runs with least-privilege permissions, and publishes only the public files.
