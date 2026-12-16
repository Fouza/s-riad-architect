<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/img/logo.png" />
  <img src="docs/logo-dark.png" alt="S.Riad Architect" width="320" />
</picture>

# S.Riad Architect — Landing Page

A modern, motion-rich landing page for an architecture & interior design bureau based in Algeria.

**[Live site →](https://s-riad-architect.netlify.app)**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-F7DF1E?logo=javascript&logoColor=black)
![Netlify](https://img.shields.io/badge/Deployed_on-Netlify-00C7B7?logo=netlify&logoColor=white)
![No dependencies](https://img.shields.io/badge/dependencies-0-success)

</div>

![Hero section](docs/hero.jpg)

## Overview

A one-page marketing site built from the client's brand book (logo, colour palette, typography and project renders). The goal was a dark, editorial look that feels premium and calm, with motion that adds polish without getting in the way.

**Zero dependencies and no build step.** Everything is hand-written HTML, CSS and JavaScript, about 15 KB of JS in total.

## Highlights

### Motion design

- **Elastic sliding pill navigation.** A custom tween engine animates each edge of a `clip-path: inset()` independently. The leading edge moves first (360 ms, `power3.out`) and the trailing edge catches up later, so the highlight *stretches* between items. It's used in the navbar, where it follows scroll-spy and hover, and in the project filters.
- **View-swap transitions.** When you filter projects, the current cards blur and fade out, then the new set re-enters with a staggered blur-up.
- **Word-by-word heading reveals.** Headings are split into words at runtime, and each word rises in from a blur with a staggered delay.
- **Scroll-scrubbed statement.** The "Who we are" paragraph lights up word by word, tied to scroll position.
- **Stacking project cards.** Sticky cards scale back slightly as the next one slides over them.
- **Signature preloader.** The handwritten logo is "drawn" with a clip-path wipe, then the curtain lifts.
- Parallax images, infinite marquees, animated counters, a cursor-following glow, film grain, and smooth accordion FAQs using the Web Animations API.

### Engineering

- **Performance.** A single `requestAnimationFrame` loop drives all scroll effects, with `IntersectionObserver` for reveals and lazy-loaded images. Only `transform`, `opacity`, `filter` and `clip-path` are animated.
- **Accessibility.** Semantic HTML (`header`, `nav`, `main`, `section`, `details`), ARIA roles on the filter tabs, alt text, keyboard-accessible controls, and full `prefers-reduced-motion` support.
- **Responsive.** Fluid `clamp()` typography and a custom mobile menu with a circular reveal. Tested at 1440 px desktop and 390 px mobile.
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
├── index.html        # Markup for all sections
├── styles.css        # Design tokens, layout, motion
├── main.js           # Slide-pill engine, reveals, scroll loop, interactions
├── netlify.toml      # Deploy config and headers
├── assets/img/       # Logo, brand mark, project renders
└── docs/             # README screenshots
```

## Run locally

No install needed. Serve the folder with any static server:

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173.

## Notes

- Brand assets and renders belong to **S.Riad Architect**.
- Testimonials, statistics and contact details are placeholder content, and the contact form isn't connected to a backend yet.

---

Designed and developed by **[Fouzi Oukacha](https://github.com/Fouza)**.
