# ImSeunghyun

Official website of ImSeunghyun.

## Version

1.1.0 / Build02

## Website

https://im-seunghyun.github.io/

## Overview

A bilingual website introducing independently developed applications and their privacy policies.

- Korean and English
- Responsive design
- Static HTML, CSS and JavaScript
- Hosted on GitHub Pages

## Project structure

- `index.html`: Homepage
- `apps/`: Application pages and privacy policies
- `assets/`: Shared styles, scripts and images
- `tools/`: Website maintenance tools
- `version.json`: Version information
- `CHANGELOG.md`: Version history

## Local preview

Run from the repository root (recommended instead of opening a file:// URL):

```sh
python -m http.server 8000
```

Open http://localhost:8000/ in the browser.

## Deployment

- GitHub Pages
- Branch: `main`
- Directory: `/ (root)`

No server-side build step is required. The .nojekyll file deploys the prepared static files directly.
GitHub Pages controls HTTP response headers; the site does not rely on a _headers file.

## Maintenance

Edit `assets/apps.js` to update the app directory and homepage carousel.
Use `nameEn` when an app has a separate English name. For page text, edit the
`data-ko` and `data-en` attributes (the localized spans are generated).
Before deployment, run:

```sh
python tools/prepare_site.py
python tools/verify_site.py
```

The preparation step synchronizes bilingual spans, pre-rendered cards and
content-based cache IDs. It does not change the version or changelog. The
verification step checks translation pairs, links, assets and generated cards.
Keep the version in this file, `version.json` and `CHANGELOG.md` synchronized.
Review application information, privacy policies and links before deployment.

### Shared visual style and font

The visual scale, spacing, colors, navigation, cards, and content typography are
centralized in `assets/site.css`; carousel-specific rules are in `assets/cards.css`.
The locally hosted ImSeunghyun Site Sans webfonts are WOFF2 derivatives of the
Pretendard Variable font supplied with the app project. A small core font covers
the current site; the full font covers subsequent text changes. Copyright and
SIL Open Font License notices are in `assets/fonts/OFL.txt`. No external font
service is required.
