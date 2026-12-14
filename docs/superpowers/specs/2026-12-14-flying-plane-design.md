# A plane that flies between sections

Date: 2026-12-14 · Status: **superseded** — built, reviewed on /dev/, then Jeb chose per-section reactions instead (see 2026-12-14-section-model-reactions-design.md). Code removed in 5cc747a.

## Intent

Section transitions animate the page but not the 3D models: the canvases only
scale/skew along with their section. Jeb wants the 3D to take part in the
transitions, with one model travelling through the whole page ("做法 2"), not
only per-section reactions.

## Storyboard (approved)

```
Home        plane circles the globe, follows the cursor (as today)
  ↓ stack   plane speeds up, climbs away from the globe to the upper right, shrinking
About       plane parks bottom-right, small, bobbing gently ("companion")
  ↓ wipe    plane rides the wipe curtain's edge left → right, "pulling" Projects open
Projects    plane parks bottom-right again
  ↓ skew    plane dives and lands beside the Contact fox
Contact     plane sits beside the fox; on touchdown the fox plays "hit" (startled), then idle
```

Everything is scrubbed by scroll, so scrolling back plays it in reverse.

## Goals / non-goals / anti-goals

- Goal: the plane is visibly one object moving through all four sections on
  desktop and mobile.
- Non-goal: the globe and the fox do not travel; globe stays draggable in Hero,
  fox stays in Contact.
- Anti-goals: the plane covering text while the visitor reads; the layer
  blocking clicks, form input or globe dragging; noticeable frame drops on
  mobile; the plane jumping (discontinuities) at any scroll position.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| 1 | Each model reacts inside its own section | Cheapest; no 3D between About and Projects |
| **2 (chosen)** | **A page-wide fixed 3D layer; the plane travels through it** | Strongest continuity; more work, one more canvas always rendering |
| 2b | Globe travels too | Globe is large and would cover content wherever it parks — rejected |

## Design

- **Flight layer**: `components/FlightLayer.jsx` — a `position: fixed; inset: 0;
  pointer-events: none; z-index: 30` wrapper (below the mobile menu z-40 and
  header z-50) with its own transparent `<Canvas>` (default camera, fov 75 at
  z = 5; `resize={{ offsetSize: true, scroll: false }}`). It holds one
  `FlyingPlane`. Hero no longer renders the plane (except under reduced motion).
- **Poses in screen space**: the plane's pose is described in normalised
  viewport coordinates (x, y ∈ −1…1, size as a fraction of viewport height,
  rotations in radians) and converted to world units at z = 0 with the camera
  frustum, so it lands in the same screen spot at any window size.
  Pure helpers in `lib/flight.js` (unit-tested).
- **Driver**: a plain `flight` object tweened by GSAP timelines that reuse the
  transition ScrollTriggers' ranges (outgoing panel `bottom bottom` → `+=100%`,
  `scrub: true`). Between boundaries the values hold, so the parked pose holds.
  `FlyingPlane` reads it every frame (`useFrame`), adds the cursor attraction
  (weighted to Hero only) and a parked bob.
- **Wipe ride**: during About→Projects the plane's x follows the curtain edge
  (same progress and ease as the wipe's clip), after a short climb from the
  parking spot to the left edge and before settling back to park.
- **Landing**: the final pose is anchored to the fox container's live
  bounding box (read each frame), blended in by a `land` value 0 → 1 during
  Projects→Contact, so the plane stays beside the fox while the visitor scrolls
  within Contact. When `land` reaches 1 the layer dispatches a
  `plane:landed` window event; Contact plays the fox's `hit` clip for ~1 s.
- **Mobile (< 768 px)**: same path, smaller plane, park closer to the corner.
  On phones the fox sits below the form, so the plane may land out of view and
  is seen once the visitor scrolls to the fox — accepted.
- **Reduced motion**: no flight layer; Hero renders the plane in its own canvas
  as before.
- **Test hook**: the layer publishes the plane's projected screen position as
  `window.__plane = { x, y }` (px) for Playwright checks.

## Verification

- `npm test` covers screen↔world conversion and pose blending.
- Playwright: plane near its old hero spot at the top; bottom-right while
  reading About and Projects; x tracks the wipe edge mid-transition; beside the
  fox after landing; continuous position over a fine scroll sweep (no jumps);
  clicks/typing still reach the form and nav through the layer; reduced motion
  has no flight layer.
- Jeb reviews on /dev/.
