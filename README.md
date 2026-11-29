# Andreas Papageorgiou: personal site

Static single-page site, published with GitHub Pages at <https://andispapageo.github.io/port/>.
Hand-written HTML, one stylesheet and one small script: no framework, no build step, no third-party requests.

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | The whole site |
| `404.html` | Not-found page (uses absolute `/port/` paths) |
| `css/site.css` | All styles: monochrome palette, hairline grid, responsive layout |
| `js/boot.js` | One line in `<head>`: marks the page as scripted so content can fade in on scroll |
| `js/site.js` | Header, mobile menu, active-section nav, scroll reveal, Work filter and case view (vanilla JS) |
| `fonts/` | Self-hosted Inter (variable) and IBM Plex Mono, Latin subset, WOFF2, with their OFL licences |
| `images/work/` | Generated project covers, do not edit by hand |
| `images/og-image.jpg`, `images/icons/`, `favicon.*` | Share image and icons |
| `tools/build-covers.mjs` | Draws the project covers from the data in the script |

## Design

- Black, white and greys with two accents, green `#4de450` and purple `#a78bfa` (darker variants on the light Capabilities section). Each section title highlights one phrase in the green-to-purple gradient.
- Inter for text, IBM Plex Mono for labels and numbers; large, tight headings; 1px hairlines instead of shadows or rounded cards.
- Sections are numbered (`01 — Profile` … `09 — Contact`). The hero has a price line that draws itself once, a pulsing live dot and soft drifting light; the platforms strip is a thin carousel that pauses on hover.
- Copy is written in the third person ("Andreas builds…", "he delivered…").
- Motion is limited to these and fades on scroll, and is turned off for visitors who prefer reduced motion.

## Project covers: one schema for all

Every project in **Work** is shown as an architecture schematic in the same format, rather than a screenshot, so the
grid always lines up and no client data, logins or third-party pages are published:

- 1200:630 (1.905:1), the Open Graph ratio; WebP at `640w` and `1280w` for cards, plus `1920 x 1008` for the case view
- columns flow left to right (sources, the delivered system, consumers); the delivered part is green with purple brackets

To add or change a project:

1. Add or edit its entry in `PROJECTS` in `tools/build-covers.mjs` (`slug`, number, category, stack line, columns; mark the part you delivered with `hi: true`).
2. Run `npm install` once, then `npm run images`.
3. Copy an existing `work-card` block in `index.html`, change the slug, text, tags, link and `data-cat` (`platforms`, `crm`, `mobile`, `cloud`), and update the counts on the filter buttons.

## Security

GitHub Pages cannot set HTTP headers, so the page carries its own policy:

- Content Security Policy (`<meta http-equiv>`): same-origin scripts, styles, images and fonts only; no inline script or style, no `eval`, no plugins, no form posts, no `<base>` tag.
- Referrer policy `strict-origin-when-cross-origin`; every external link uses `rel="noopener noreferrer"`.
- No third-party JavaScript, CDNs, fonts or trackers, and no JavaScript dependencies at all.
- The deploy workflow pins actions to commit SHAs, runs with least-privilege permissions, and publishes only the public files.
