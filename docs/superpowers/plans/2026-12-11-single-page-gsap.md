# Single-page GSAP scroll portfolio — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the four routed pages with one scrolling page whose sections enter with a GSAP stacked-card transition.

**Architecture:** `App.jsx` renders `Navbar` + four section components in one `<main>`. A Lenis instance (synced to `gsap.ticker` / ScrollTrigger) provides smooth scrolling; one hook builds the pin/scale transitions between sections, another builds the content reveals. Pure helpers (section ids, path → section) live in `src/lib/sections.js` and are unit-tested with `node --test`.

**Tech Stack:** React 18, Vite 6, Tailwind 3, @react-three/fiber, gsap 3.15 (+ ScrollTrigger, SplitText), @gsap/react 2, lenis 1.3.

**Spec:** `docs/superpowers/specs/2026-12-11-single-page-gsap-design.md`

## Global Constraints

- Work and commit on branch `dev`; author `Jeb Lee <32628248+jishen027@users.noreply.github.com>`; never push to `main`.
- Section order and ids: `home`, `about`, `projects`, `contact`.
- Base path comes from `import.meta.env.BASE_URL` (`/` in production, `/dev/` on preview); `404.html` redirect logic stays as is.
- Desktop transition: outgoing `scale 1 → 0.92`, dim to 0.5 brightness; mobile (`max-width: 767px`): `scale → 0.96`, no dim. Entering section top radius `32px → 0`.
- Content reveal: `start: "top 70%"`, `once: true`, stagger 0.06–0.08 s.
- `prefers-reduced-motion: reduce` → no Lenis, no pins, no transforms; content visible.
- Matomo is skipped on `/dev/`; production records one virtual page view per section on first activation, paths `/`, `/about`, `/projects`, `/contact`.
- No new lint errors in touched files (`npx eslint <files>`); `npm run build` passes.

## Review Focus

1. **Phone swipe on the hero canvas** — vertical swipe must scroll the page; covered in Task 4 (Playwright touch scroll check).
2. **Deep link to a tall section** (`/dev/projects`) — must land at the top of Projects after pins are measured; covered in Task 5 (Playwright URL check).
3. **Window resize / rotate** mid-page — pins must be rebuilt (`gsap.matchMedia` + `ScrollTrigger.refresh`); covered in Task 3 (resize then screenshot).
4. **Reduced motion** — all content visible without scrolling animations; covered in Task 3 (Playwright `reducedMotion: "reduce"` check: every `[data-reveal]` has opacity 1).
5. **Contact form still works** (mailto link) after becoming a section; covered in Task 2 (Playwright: submit builds a `mailto:` href).

---

### Task 1: Dependencies and pure section helpers

**Files:**
- Modify: `package.json` (add `gsap`, `@gsap/react`, `lenis`; remove `react-router-dom` in Task 2 once unused)
- Create: `src/lib/sections.js`
- Test: `src/lib/sections.test.js` (run with `node --test`; add script `"test": "node --test src/lib/"`)

**Interfaces:**
- Produces: `SECTIONS: Array<{id: string, label: string, path: string}>` (`home→"/"`, `about→"/about"`, `projects→"/projects"`, `contact→"/contact"`); `sectionFromLocation(pathname: string, hash: string, base: string): string | null`.

- [ ] Write tests: `sectionFromLocation("/about","","/") === "about"`; `("/dev/projects","","/dev/") === "projects"`; `("/dev/","#contact","/dev/") === "contact"`; `("/","","/") === null`; `("/dev","","/dev/") === null`; `("/nope","","/") === null`; trailing slash `("/about/","","/") === "about"`.
- [ ] Run `npm test` → fails (module missing).
- [ ] Implement `src/lib/sections.js`; hash wins over path; returns `null` for home or unknown.
- [ ] `npm test` passes; `npm i gsap @gsap/react lenis`; commit.

### Task 2: One page — sections, App, Navbar

**Files:**
- Rename/convert: `src/pages/{Home,About,Projects,Contact}.jsx` → `src/sections/{Hero,About,Projects,Contact}.jsx` (keep JSX; outer element becomes `<section id=… data-section>`)
- Modify: `src/App.jsx`, `src/components/Navbar.jsx`, `src/components/HomeInfo.jsx`, `src/pages/index.js` → `src/sections/index.js`
- Delete: `src/pages/` after move; remove `react-router-dom` from `package.json`

**Interfaces:**
- Consumes: `SECTIONS` (Task 1).
- Produces: each section root has `id`, `data-section`, class `stack-section`; `scrollToSection(id: string): void` exported from `src/lib/scroll.js` (Task 3 fills in Lenis; here it falls back to `element.scrollIntoView({behavior:"smooth"})`); `Navbar` prop `active: string`.

- [ ] Move pages, strip `react-router-dom` imports; `Link`/`NavLink` → `<button>`/`<a href="#id">` calling `scrollToSection`.
- [ ] Home side rails and About grid overlay: `fixed` → `absolute` inside their section.
- [ ] Remove `<CTA />` from Hero, About, Projects; keep one at the end of Contact.
- [ ] `App.jsx`: `<Navbar active={active}/>` + `<main>` with the four sections; `active` from an IntersectionObserver for now (Task 3 swaps to ScrollTrigger).
- [ ] Build passes; Playwright: page has 4 `[data-section]`; clicking "About" scrolls `#about` into view; Contact form submit sets a `mailto:jebl@thaumion.com` href. Commit.

### Task 3: Smooth scroll, stacked transitions, content reveals

**Files:**
- Create: `src/lib/scroll.js`, `src/hooks/useStackedSections.js`, `src/hooks/useReveal.js`
- Modify: `src/App.jsx`, section files (add `data-reveal` / `data-reveal-title` attributes), `src/index.css` (`.stack-section` base styles)

**Interfaces:**
- Produces: `initSmoothScroll(): () => void` (creates Lenis unless reduced motion, wires `lenis.on("scroll", ScrollTrigger.update)` and `gsap.ticker`, returns cleanup); `scrollToSection(id: string, opts?: {immediate?: boolean}): void`; `useStackedSections(containerRef: RefObject<HTMLElement>, onActive: (id: string) => void): void`; `useReveal(containerRef): void` animating `[data-reveal-title]` (SplitText words, masked slide-up) and `[data-reveal]` (y 40 → 0, opacity 0 → 1, staggered) per section.

- [ ] `useStackedSections` per Global Constraints values via `gsap.matchMedia()` (`"(min-width: 768px) and (prefers-reduced-motion: no-preference)"`, `"(max-width: 767px) and (prefers-reduced-motion: no-preference)"`); trigger = outgoing section, `start: "bottom bottom"`, `end: "+=100%"`, `pin: true`, `pinSpacing: false`, `scrub: true`; z-index rising with order; also reports active section via `ScrollTrigger` `onToggle` on `top center`.
- [ ] `ScrollTrigger.refresh()` after `window` `load` and after each R3F `Suspense` resolves (call from a tiny `onReady` effect).
- [ ] Playwright (1440×900 and 390×844): screenshot mid-transition at each boundary; resize 1440→390 then scroll — no overlapping/blank screen; `reducedMotion: "reduce"` → all `[data-reveal]` computed opacity is 1. Commit.

### Task 4: 3D performance and touch

**Files:**
- Modify: `src/sections/Hero.jsx`, `src/sections/Contact.jsx`, `src/models/Eearth.jsx`, `src/models/Plane.jsx`
- Create: `src/hooks/useInView.js`

**Interfaces:**
- Produces: `useInView(ref, rootMargin?: string): boolean`.

- [ ] Hero `<Canvas frameloop={inView ? "always" : "never"}>`; Contact canvas mounts only when `useInView(ref, "100% 0px")` first true, then same frameloop rule.
- [ ] Canvas style `touch-action: pan-y`; in `Eearth.jsx` ignore pointer drags whose first 10 px are more vertical than horizontal when `pointerType === "touch"`, and don't `preventDefault` them. Drop the unused `Island`/`Sky` imports from the hero.
- [ ] Playwright mobile (hasTouch): swipe up on hero → `scrollY > 0`. Commit.

### Task 5: Deep links and analytics

**Files:**
- Modify: `src/App.jsx`; Create: `src/lib/analytics.js`; Modify: `CLAUDE.md` (architecture section: single page, GSAP/Lenis, no router, all sections light)

**Interfaces:**
- Consumes: `sectionFromLocation`, `scrollToSection(id, {immediate:true})`, `onActive`.
- Produces: `trackSection(id: string): void` — first call per id pushes `setCustomUrl(base path + path)`, `setDocumentTitle`, `trackPageView` to `window._paq`; no-op when `_paq` missing.

- [ ] On mount after first `ScrollTrigger.refresh()`, jump to `sectionFromLocation(...)` if any, then `history.replaceState` to the canonical path.
- [ ] Playwright with the GitHub-Pages-like server: `/dev/projects` → `#projects` top within ±2 px of viewport top; `/dev/contact` likewise; `/dev/about` header link "Projects" scrolls there. Commit.

### Task 6: Verify and publish preview

- [ ] `npm test`, `npm run build`, `npx eslint src/App.jsx src/lib src/hooks src/sections src/components/Navbar.jsx` all pass.
- [ ] Production + `/dev/` combined build served locally passes all Playwright checks above; review screenshots by eye.
- [ ] Push `dev`; confirm the Deploy run succeeds; send Jeb the `/dev/` link with screenshots.
