# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server at http://localhost:5173/
npm run build     # Production build to ./dist
npm run preview   # Preview the production build locally
npm run lint      # ESLint with zero warnings allowed
npm test          # node --test unit tests for pure helpers in src/lib
```

Only the pure helpers in `src/lib` have unit tests. UI behaviour (scrolling, transitions, deep links) was verified with Playwright against a local build; there is no browser test suite in the repo.

## Architecture

Single-page React portfolio deployed to GitHub Pages at the custom domain `portfolio.promptnotfound.com` (root path `/`, see `public/CNAME`). CI (`/.github/workflows/node.js.yml`) runs on push to `main` or `dev` and always deploys both: `main` at `/`, `dev` at `/dev/` (preview, built with `BASE_PATH=/dev/`). Work on `dev`, check the preview, then merge to `main`.

### Page structure (one page, no router)

`src/App.jsx` renders a fixed `<Navbar>` and one `<main>` holding four sections, each wrapped in a `[data-panel]` div:

| Section id | Component | Content |
|---|---|---|
| `#home` | `sections/Hero` | Full-screen Earth + Plane canvas, hero copy |
| `#about` | `sections/About` | Profile, skills grid, experience timeline (tall) |
| `#projects` | `sections/Projects` | Project cards grid (tall) |
| `#contact` | `sections/Contact` | Contact form + 3D fox, then the single CTA footer |

All content data (skills, experiences, projects, socialLinks) lives in `src/constants/index.js`. Section ids, labels and their legacy paths are in `src/lib/sections.js`.

### Scrolling and motion (GSAP)

- `src/lib/scroll.js`: Lenis smooth scrolling driven by `gsap.ticker` (feeds `ScrollTrigger.update`); `scrollToSection(id, {immediate})` is what the navbar and buttons call. Measures the `pin-spacer`, not the panel, because a pinned panel is `position: fixed`.
- `src/hooks/useStackedSections.js`: section transitions. A panel pins when its bottom reaches the viewport bottom (`pinSpacing: false`) while the next panel scrolls over it. Each boundary uses its own effect, picked by the incoming panel's `data-transition` in `App.jsx`: `stack` (Home→About: outgoing shrinks + dims via `--dim` → `::after` overlay, incoming card with 32px corners), `wipe` (About→Projects: incoming revealed by a curtain drawn left to right, outgoing slides left a little and dims; the clip is removed once landed), `skew` (Projects→Contact: outgoing pushed up with parallax and fades, incoming slides in skewed and straightens). Values for desktop/mobile are in `SETTINGS`. Also reports the active section.
- `src/hooks/useReveal.js`: `[data-reveal-title]` titles split into words (SplitText, masked slide-up); `[data-reveal]` elements fade/rise in via `ScrollTrigger.batch`. Words inside a `bg-clip-text` gradient span get the gradient classes copied onto them.
- Hold: a `[data-hold]` spacer after the Hero panel gets `HOLD` (0.6) screens of height from `useStackedSections` (0 under reduced motion); the Hero pin is extended by it and its stacked-card tween waits for it, so the Hero holds still while only its 3D moves, then About slides in.
- Model reactions (scrubbed by scroll, reversible): `hooks/useScrollProgress.js` keeps a ScrollTrigger range's progress/direction in a ref that models read in `useFrame`; the mappings are pure functions in `lib/reactions.js` (unit-tested). Home → About (from the hold's `top bottom` to the `#about` panel's `top top`; the plane is half way round, beside the globe, at the end of the hold): the globe spins faster (`earthSpin(p)`) and the plane orbits it. The orbit angle θ only ever increases (`stepOrbit`): scrolling down targets the back (0 → π, `orbitTarget`), scrolling up carries on round the other side to the front (π → 2π), so the plane never flies backwards. `orbitPose(θ, scene)` gives the position: from the Hero spot it closes in on the globe (blend weight `((1+cos θ)/2)^HUG_EASE`, 20) and then hugs it round the equator, `HUG_GAP` (1.0, includes the globe's cursor drift) clear of the surface after allowing for the plane's own size at that depth (solved by fixed-point iteration). On portrait phones the globe is wider than the screen, so the plane passes beyond the edges at the sides. The scene uses sizes measured from the models' vertices — globe radius 9.25 × scale, plane ≈1.2 × scale including its spinning propeller (ignore its zero-size helper meshes). The plane's position is set exactly on the path (only the cursor offset is smoothed), otherwise lag would bring it closer to the globe than computed. Tests check it never touches the globe and hugs it all round, a heading along the path, and a scale factor that keeps only `PERSPECTIVE` (15%) of the shrink with distance. Behind the globe by 60% of the slide-in. Headings use `rotation.y = atan2(dx, dz)` for both models; the plane turns by the shortest angle. Fox (`[data-fox]` `top bottom` → `center center`): `foxEntry(p, direction)` walks it from back right (`FOX_START`) diagonally forward to its spot, then hands back to the form-driven clip; scrolling back it walks away into the distance. While walking, the `walk` clip is paused and its time is set from the distance walked (`foxWalkTime`, `FOX_STRIDE` = 1.8, tuned by measuring planted-foot slide), so steps keep pace with the movement. The playing clip is exposed as `data-fox-anim`.
- Everything is disabled under `prefers-reduced-motion: reduce` (no Lenis, no pins, no model reactions, content visible).
- To animate new content, add `data-reveal` / `data-reveal-title`; don't add `position: fixed` inside a section (sections get transformed).

### Deep links

`public/404.html` redirects unknown paths to `index.html` (keeping the `/dev` segment for the preview). On load, `App.jsx` resolves `/about`, `/projects`, `/contact` or `#hash` with `sectionFromLocation`, jumps there, and resets the URL to the base path.

### 3D models

All models are in `src/models/` and load `.glb` assets from `src/assets/3d/` via `useGLTF`. Vite is configured with `assetsInclude: ['**/*.glb']` to handle binary model files.

Key interaction patterns shared across models:
- Pointer events (drag-to-rotate) are registered on `gl.domElement` inside `useEffect`, not on the mesh directly.
- `useFrame` drives per-frame animation: continuous self-rotation, inertia with `dampingFactor = 0.95`, and cursor-attraction (mouse position normalized to −1…+1, then smoothly lerped toward the cursor).
- `Earth` and `Plane` both implement cursor-attraction — the model floats toward the cursor relative to a captured `basePosition`.
- `Island` and `Earth` emit `setCurrentStage(1–4 | null)` by mapping `normalizedRotation` ranges (the info cards that used this are currently disabled; `Island`, `Sky`, `Bird` are unused).
- Canvases use `resize={{ offsetSize: true, scroll: false }}`: the transitions scale/skew sections, and R3F's default getBoundingClientRect measuring would resize the canvas every frame and make the models drift.
- The hero canvas pauses (`frameloop="never"`) when scrolled out of view; the Contact fox canvas mounts only when Contact is within a screen. The hero canvas uses `touch-action: pan-y` so swipes scroll the page.
- `Fox` uses `useAnimations` with named clips (`"idle"`, `"walk"`, `"hit"`) controlled by a `currentAnimation` prop from `Contact.jsx`.

### Styling system

Tailwind v3 with two semantic color tokens defined in `tailwind.config.js`:
- `surface` = `#F2F2F2` (light background of every section), `foreground` = `#1A1A1A` (text)
- `bg-foreground` / `text-surface` — inverted (buttons)

Primary font is **Work Sans**; monospace decorative labels use **IBM Plex Mono** applied via inline `style={{ fontFamily: "'IBM Plex Mono', monospace" }}`. Utility classes like `.header`, `.info-box`, `.neo-btn`, `.cta` are defined in `src/index.css`.

### Contact form

`Contact.jsx` has no mail service: submitting the form opens the visitor's own email app (a `mailto:` link) addressed to `CONTACT_EMAIL` (jebl@thaumion.com), with the subject and message filled in. The address is also shown as a link under the heading. No environment variables are needed.

### Analytics

The Matomo script is injected via `index.html` (skipped on `/dev/`). `src/lib/analytics.js` `trackSection(id)` sends one virtual page view per section the first time it becomes active, using the old paths (`/`, `/about`, `/projects`, `/contact`). The preview build never tracks.
