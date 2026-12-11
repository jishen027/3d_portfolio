# Single-page scroll portfolio with GSAP stacked-card section transitions

Date: 2026-12-11 · Branch: `dev` (preview at https://portfolio.promptnotfound.com/dev/) · Status: draft for approval

## Intent

Jeb wants the portfolio to stop being four routed pages and become one page that
the visitor scrolls through with the mouse wheel. Moving from one part to the next
should feel like a page transition, driven by GSAP. Reference he likes:
https://www.squared-media.nl/ — specifically **how each section enters**.

## Goals

- One page containing, in order: Home (hero + 3D), About, Projects, Contact.
- Each section enters with a GSAP "stacked card" transition (Approach A below).
- After a section lands, its own content reveals in sequence (title, then items).
- The existing visual design is kept: typography, colours, dark/light alternation,
  3D models, copy. This is a navigation and motion change, not a redesign.
- Works on desktop and mobile; respects `prefers-reduced-motion`.
- All work happens on `dev` and is reviewed at `/dev/` before merging to `main`.

## Non-goals

- No content rewrite (location, years of experience, AI Engineer positioning etc.
  from the earlier design review stay out of scope).
- No new sections, CMS, or chatbot.
- No visual redesign of cards, timeline, or form.
- No asset clean-up beyond what this change touches (the 27 MB `hero.jpg`,
  `sakura.mp3`, unused models are a separate task).

## Anti-goals (would count as failure even if it "works")

- Scroll-jacking that fights the wheel/trackpad, or sections that can't be scrolled
  past on mobile.
- Content taller than the screen (About, Projects) being cut off or needing an
  inner scrollbar.
- Noticeable jank because two WebGL canvases render at once.
- Old links (`/about`, `/projects`, `/contact`, and their `/dev/…` versions)
  breaking.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | **Stacked cards.** When a section's bottom reaches the viewport bottom, it pins, scales down slightly and darkens; the next section slides up over it with rounded top corners, then its contents stagger in. | Strongest "page change" feeling and fits the dark/light alternation. Needs care with tall sections and a separate tuning for mobile. |
| B | Clip-path wipe reveals the next section, then contents stagger in. | Simpler, clean; but no layered depth, feels like flipping rather than moving. |
| C | Normal scroll; only inner content animates in on enter. | Simplest and lightest; but no visible section-to-section transition, which is what Jeb asked for. |

Jeb picked **A** on 2026-12-11.

## Design

### Libraries (builder's call, stated)

- `gsap` with `ScrollTrigger` (free, incl. `SplitText` since GSAP 3.13; if the
  installed version lacks it, split titles manually into spans).
- `@gsap/react` for the `useGSAP` hook (scoped contexts, automatic cleanup).
- `lenis` for smooth wheel scrolling, driven from `gsap.ticker` and feeding
  `ScrollTrigger.update`.
- Remove `react-router-dom` once nothing imports it.

### Page structure

`App.jsx` renders a fixed `Navbar` and a single `<main>` with four sections:

```
<section id="home">      dark   — hero text + Earth/Plane canvas (h-screen)
<section id="about">     dark   — profile, skills grid, experience timeline (tall)
<section id="projects">  light  — project cards grid (tall)
<section id="contact">   light  — form + Fox canvas, then the single CTA/footer
```

- The four page components become section components (same JSX, minus the outer
  route wrapper). The CTA footer, currently repeated at the bottom of every page,
  appears once, at the end of Contact.
- Elements that are `position: fixed` inside a page today (Home side rails, About
  background layer) become `absolute` within their section so they don't bleed
  into other sections.
- About and Home are both dark and adjacent. To keep the card edge visible, each
  entering section gets rounded top corners and a soft top shadow; About may use a
  one-step lighter surface tone if the edge still reads poorly (builder to judge
  on the preview).

### Stacked-card transition (per section boundary)

For each section except the last, one ScrollTrigger timeline:

- **Trigger:** the *outgoing* section, `start: "bottom bottom"` (so tall sections
  are fully scrolled first), `end: "+=100%"`, `pin: true`, `pinSpacing: false`,
  `scrub: true`.
- **Outgoing section:** `scale 1 → 0.92`, `filter brightness 1 → 0.5` (or a dark
  overlay's opacity 0 → 0.6), `transformOrigin: "center top"`.
- **Incoming section:** naturally scrolls up over it (higher `z-index`),
  `border-radius` top corners `32px → 0` as it reaches the top.
- **Incoming content reveal:** a separate, non-scrubbed timeline per section
  (`start: "top 70%"`, `once: true`): section label → title split by words/chars
  sliding up from a mask → body copy fade/translate → items staggered
  (skills tiles, timeline entries, project cards, form fields), ~0.06–0.08 s apart.
- Pins are created top-to-bottom and `ScrollTrigger.refresh()` runs after 3D
  models / fonts / images load, so tall-section measurements stay correct.

### Mobile (< 768 px)

- Same structure. The pin/scale effect stays but is lighter: `scale → 0.96`, no
  brightness change if it costs frames; content stagger kept.
- Built with `gsap.matchMedia()` so desktop and mobile timelines are separate and
  cleaned up on resize.
- **Touch on the hero canvas:** today `Earth` calls `preventDefault` on pointer
  events across a full-screen canvas, which would block vertical page scrolling on
  phones. The canvas gets `touch-action: pan-y` and rotation only reacts to
  horizontal drags on touch; vertical swipes scroll the page.

### Reduced motion

Under `prefers-reduced-motion: reduce`: no Lenis, no pins, no scale; sections
stack normally and content is visible immediately (or a plain 0.2 s fade).

### Navigation

- Navbar links become buttons that call `lenis.scrollTo("#about")` etc.
- Active link follows the section in view (ScrollTrigger `onToggle`).
- Navbar text stays readable over dark and light sections: switch its colour
  according to the active section (or `mix-blend-mode: difference` if simpler).
- Home's "View projects" button scrolls to `#projects`.
- Mobile menu: tapping a link closes the overlay, then scrolls.

### Deep links and URLs

- `/about`, `/projects`, `/contact` (and `/dev/…`) still arrive via the existing
  `404.html` → `index.html` redirect. On load, the app reads the path after
  `import.meta.env.BASE_URL` (or a `#hash`) and jumps to that section without
  animation.
- While scrolling, the URL is not rewritten (keeps history clean). Builder may
  switch to `history.replaceState` per section if it proves useful.

### 3D performance

- Each `<Canvas>` uses `frameloop="demand"` or is paused (`frameloop="never"`)
  while its section is off screen, toggled by ScrollTrigger / IntersectionObserver.
- The Contact `Fox` canvas mounts lazily when Contact is within ~1 screen of the
  viewport, so first load only pays for the hero models.

### Analytics

`MatomoTracker` currently fires on route change. Replace with one virtual page
view per section the first time it becomes active (`/about`, `/projects`, …), so
Matomo reports keep comparable paths. Still skipped on `/dev/`.

## Constraints

- React 18 + Vite 6 + Tailwind 3 + R3F stay as they are.
- GitHub Pages hosting with the `/dev/` preview set up on 2026-12-11
  (`BASE_PATH`, `404.html` segment handling) must keep working.
- Commits on `dev`, author Jeb's GitHub identity; merge to `main` only after Jeb
  approves the preview.

## Left to the builder

Exact easing curves and durations, split granularity (words vs chars) per title,
whether the outgoing-section dim uses `filter` or an overlay, and the About
surface tone tweak — all judged on the `/dev/` preview and adjustable after Jeb
looks at it.

## Verification

- `npm run build` passes; lint has no new errors in touched files.
- Headless check of `/dev/`, `/dev/about`, `/dev/projects`, `/dev/contact` deep
  links landing on the right section.
- Screenshots at desktop (1440×900) and mobile (390×844) mid-transition for each
  boundary, plus a reduced-motion pass.
- Jeb reviews on https://portfolio.promptnotfound.com/dev/.
