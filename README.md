<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/img/logo.png" />
  <img src="docs/logo-dark.png" alt="S.Riad Architect" width="320" />
</picture>

# S.Riad Architect — Landing Page

A modern, motion-rich website for an architecture & interior design studio based in Algiers, in French, English and Arabic.

**[Live site →](https://s-riad-architect.netlify.app)**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-F7DF1E?logo=javascript&logoColor=black)
![Netlify](https://img.shields.io/badge/Deployed_on-Netlify-00C7B7?logo=netlify&logoColor=white)
![No dependencies](https://img.shields.io/badge/dependencies-0-success)

</div>

![Hero section](docs/hero.jpg)

## Overview

A one-page site for an architecture and interior design studio in Algiers, built from the client's brand book and their own project renders. The goal was a dark, editorial look that feels premium and calm, with motion that adds polish without getting in the way.

**Zero dependencies and no build step.** Everything is hand-written HTML, CSS and JavaScript.

## Highlights

### Content and features

- **Three languages, including right-to-left.** French by default, English and Arabic on demand. Each language is a small dictionary loaded only when needed, and the layout mirrors for Arabic because the CSS uses logical properties throughout.
- **Portfolio of 21 projects.** Six category filters, a full-screen project page (type, location, area, concept, render gallery) and a swipeable lightbox. Both live in browser history, so the phone's Back button closes them and the reader returns to the same filter and scroll position.
- **Services and an 8-step work method** that expand in place. Switching step never moves the title you tapped: the previous panel closes instantly and the scroll offset is compensated.
- **Contact form that opens WhatsApp** (or e-mail) with a pre-written message built from the fields the visitor filled in. Nothing is sent from the page, so there is no backend to run.
- **Optimised media.** About 290 renders resized to two widths and served with `srcset`, lazy-loaded, with self-hosted variable fonts.

### Motion design

- **Elastic sliding pill navigation.** A custom tween engine animates each edge of a `clip-path: inset()` independently. The leading edge moves first (360 ms, `power3.out`) and the trailing edge catches up later, so the highlight *stretches* between items. It's used in the navbar, where it follows scroll-spy and hover, and in the project filters.
- **View-swap transitions.** When you filter projects, the current cards blur and fade out, then the new set re-enters with a staggered blur-up.
- **Word-by-word heading reveals.** Headings are split into words at runtime, and each word rises in from a blur with a staggered delay.
- **Scroll-scrubbed statement.** The "Who we are" paragraph lights up word by word, tied to scroll position.
- **Stacking project cards.** Sticky cards scale back slightly as the next one slides over them.
- **Signature preloader.** The handwritten logo is "drawn" with a clip-path wipe, then the curtain lifts.

### Engineering

- **Smooth on phones and in-app browsers.** On touch devices nothing is moved by JavaScript on scroll: parallax and card stacking run as scroll-driven CSS animations on the compositor, which removed a visible shake in the Messenger and Samsung browsers.
- **Tested across engines.** A Playwright script drives Chromium, WebKit and Firefox at eleven phone, tablet and desktop sizes in all three languages. It checks for horizontal overflow at every scroll position, exercises the filters, project pages, lightbox, accordions and Back button, and verifies the generated WhatsApp and e-mail messages.
- **Accessibility.** Semantic HTML, ARIA states on tabs and accordions, focus trapping in dialogs, keyboard access everywhere, and full `prefers-reduced-motion` support.
- **Deployment.** Netlify with security headers and asset caching configured in `netlify.toml`.

## Screenshots

| About | Services |
|---|---|
| ![About section](docs/about.jpg) | ![Services section](docs/services.jpg) |

| Projects | Mobile |
|---|---|
| ![Projects section](docs/projects.jpg) | <img src="docs/mobile.jpg" alt="Mobile view" width="260" /> |

## Project structure

```
.
├── index.html        # Markup for all sections (French)
├── styles.css        # Design tokens, layout, motion
├── main.js           # Languages, slide-pill engine, projects, forms, scroll loop
├── js/projects.js    # Project data in three languages
├── lang/             # English and Arabic dictionaries
├── netlify.toml      # Deploy config and headers
├── assets/           # Fonts, logo, project renders, step illustrations
└── docs/             # README screenshots
```

## Run locally

No install needed. Serve the folder with any static server:

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173.

## Notes

- Brand assets, renders and texts belong to **S.Riad Architect**.
- The English and Arabic versions are draft translations awaiting the studio's review.

---

Designed and developed by **[Fouzi Oukacha](https://github.com/Fouza)**.
