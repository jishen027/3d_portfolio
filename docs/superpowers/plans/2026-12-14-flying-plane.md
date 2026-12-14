# Flying plane — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One plane travels through all four sections, driven by the section-transition scroll ranges.

**Architecture:** A fixed, click-through overlay canvas renders `FlyingPlane`. GSAP scrubs a plain `flight` object over the same ScrollTrigger ranges as the transitions; the plane converts its screen-space pose to world space every frame and blends in a fox-anchored landing pose.

**Tech Stack:** React 18, @react-three/fiber 8, drei, gsap 3.15 ScrollTrigger.

**Spec:** `docs/superpowers/specs/2026-12-14-flying-plane-design.md`

## Global Constraints

- Branch `dev`; author `Jeb Lee <32628248+jishen027@users.noreply.github.com>`; no pushes to `main`.
- Overlay: `fixed inset-0 pointer-events-none z-30`; camera fov 75 at z 5; `resize={{ offsetSize: true, scroll: false }}`.
- Breakpoint 768 px (matches `useStackedSections`); disabled under `prefers-reduced-motion: reduce`.
- Flight ranges = outgoing panel `start: "bottom bottom"`, `end: "+=100%"`, `scrub: true`, `invalidateOnRefresh: true`.
- Wipe ease is `power1.inOut` (must match `useStackedSections`).

## Review Focus

1. Clicks and typing through the overlay (nav links, form inputs, globe drag) — Task 3 e2e.
2. Plane continuity over a fine scroll sweep, including scrolling back up — Task 3 e2e (max jump between 40 px scroll steps < 15 % of viewport).
3. Window resize mid-page re-derives poses (function-based values + `invalidateOnRefresh`) — Task 3 e2e resize check.
4. Fox not mounted yet when landing (lazy mount) — `hit` must not throw; Task 3 e2e page errors.
5. Reduced motion: no overlay, plane still in Hero — Task 3 e2e.

---

### Task 1: Pure flight helpers

**Files:** Create `src/lib/flight.js`; Test `src/lib/flight.test.js`

**Interfaces — Produces:**
- `visibleSize(fov: number, distance: number, aspect: number): {width: number, height: number}` (world units at that distance).
- `screenToWorld(nx: number, ny: number, size: {width, height}): {x: number, y: number}` (nx, ny ∈ −1…1, +y up).
- `mixPose(a: Pose, b: Pose, t: number): Pose` with `Pose = {x, y, size, rx, ry, rz}` (linear per field, t clamped 0…1).
- `rectToPose(rect: {left, top, width, height}, viewport: {width, height}, size: number): Pose` — pose centred on the rect's left-centre region (x at 30 % of the rect width, y at 35 % from its top), rotations of the landed pose.
- `POSES: {desktop: Record<"hero"|"climb"|"park"|"edgeStart"|"dive", Pose>, mobile: same}`.

- [ ] Tests: `visibleSize(75,5,2).height ≈ 7.673` (±0.001) and `.width ≈ 15.346`; `screenToWorld(1,-1,{width:10,height:6})` → `{x:5,y:-3}`; `mixPose` at 0, 0.5, 1 and clamps 1.5 → b; `rectToPose({left:100,top:200,width:400,height:400},{width:1000,height:800},0.1)` → `x = ((100+120)/1000)*2-1 = -0.56`, `y = -(((200+140)/800)*2-1) = 0.15`.
- [ ] `npm test` fails → implement → passes → commit.

### Task 2: Flight layer, plane and scroll driver

**Files:** Create `src/components/FlightLayer.jsx`, `src/models/FlyingPlane.jsx`, `src/hooks/useFlight.js`; Modify `src/App.jsx`, `src/sections/Hero.jsx` (plane only when reduced motion), `src/sections/Contact.jsx` (listen for `plane:landed`, `data-fox-anchor` on the fox container).

**Interfaces:**
- Consumes: Task 1 helpers.
- Produces: `useFlight(containerRef): FlightState` (`{pose: Pose, land: number, attract: number, park: number, edge: number|null}` mutable object; GSAP timelines in a `gsap.matchMedia` context per breakpoint); `<FlightLayer flight={FlightState} />`; window event `plane:landed`; `window.__plane = {x, y}` (px).

- [ ] Boundary 0 (Home→About): `pose` hero → climb (40 %) → park; `attract` 1 → 0; `park` 0 → 1.
- [ ] Boundary 1 (About→Projects): 0–20 % park → edgeStart, `park` 1 → 0; 20–90 % `edge` follows `power1.inOut(progress)` mapped to x −1…1; 90–100 % back to park, `park` → 1.
- [ ] Boundary 2 (Projects→Contact): park → dive (50 %) → `land` 0 → 1 (50–100 %); dispatch `plane:landed` on `onLeave`.
- [ ] `FlyingPlane`: each frame pose = mix(flight pose, fox pose from `[data-fox-anchor]` rect, land); x overridden by edge when non-null; cursor offset × attract; bob × park; publishes `window.__plane`.
- [ ] Build passes; commit.

### Task 3: Verify

- [ ] e2e: hero position within 15 % of viewport of the old plane spot; parked bottom-right on About and Projects (x > 70 %, y > 60 % of viewport); mid-wipe plane x within 12 % of the curtain edge; landed within the fox container rect; sweep continuity down and up; nav click and form typing work; resize re-derives park position; reduced motion → no `[data-flight-layer]`, Hero has 2 meshes' canvas as before; no page errors.
- [ ] Full previous suite still green; push `dev`; screenshots to Jeb.
