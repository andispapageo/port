# Andreas Papageorgiou: personal site

Static single-page site built on the Glint template, published with GitHub Pages at
<https://andispapageo.github.io/port/>. No build step; no third-party requests.

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | The whole site |
| `404.html` | Not-found page (uses absolute `/port/` paths) |
| `css/base.css`, `css/vendor.css`, `css/main.css` | Glint template styles (kept as shipped, two broken image paths fixed) |
| `css/fonts.css` | Only the Montserrat and Lora faces the site uses, WOFF2 only |
| `css/custom.css` | All site-specific changes: project image frame, SVG icons, Open Source section |
| `js/jquery-3.7.1.min.js`, `js/plugins.js`, `js/main.js` | Template scripts; jQuery upgraded from 3.2.1 |
| `images/work/` | Generated project images, do not edit by hand |
| `assets-src/work/` | Source screenshots for the project images (not deployed) |
| `tools/build-images.mjs` | Builds the project images from the sources |

## Project images: one schema for all

Every project in **Works** uses the same image format, so the grid always lines up:

- cropped from the top to **1200:630** (1.905:1)
- **WebP**, at `640w` and `1280w` for the grid, plus an uncropped `-full` version (max 1920px wide) for the lightbox
- shown inside the same browser-style frame on the template's black backdrop

To add or replace a project:

1. Put the screenshot in `assets-src/work/<name>.png`. Remove emails, account numbers or client data first: this repo is public.
2. Run `npm install` once, then `npm run images`. It prints the full-size dimensions.
3. Copy an existing `masonry__brick` block in `index.html`, change `<name>`, the text, the links, and set `data-size` to the printed full-size dimensions.

## Security

GitHub Pages cannot set HTTP headers, so the page carries its own policy:

- Content Security Policy (`<meta http-equiv>`): same-origin scripts, styles, images and fonts only; no inline script, no `eval`, no plugins, no form posts, no `<base>` tag. The two style hashes allow Modernizr's feature tests and nothing else.
- Referrer policy `strict-origin-when-cross-origin`; every external link uses `rel="noopener noreferrer"`.
- No third-party JavaScript, CDNs, fonts or trackers. jQuery 3.7.1 fixes the known 3.2.1 vulnerabilities.
- The deploy workflow pins actions to commit SHAs, runs with least-privilege permissions, and publishes only the public files.
