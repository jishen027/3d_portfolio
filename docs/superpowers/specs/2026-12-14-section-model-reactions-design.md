# 3D models react to section transitions (approach 1)

Date: 2026-12-14 · Branch: `dev` · Status: approved (Jeb chose approach 1 after trying approach 2)

## Intent
The section transitions move the page; the 3D models should take part too,
each inside its own section, without a page-wide 3D layer.

## Behaviour (scrubbed by scroll, reverses when scrolling back)
- **Home → About ("departure")**, over the About panel's `top bottom` → `top top`:
  the globe spins faster and recedes (moves away from the camera); the plane
  banks and flies off towards the upper right. Cursor attraction fades out.
- **Fox walk-in**, over the fox container's `top bottom` → `center center`
  (works on desktop, where the fox is beside the form, and on mobile, where it
  is below it): the fox walks in from beyond the right edge of its canvas to
  its spot, playing `walk`, then goes back to the form-driven animation
  (`idle` / `walk` on focus / `hit` on submit). Scrolling back, it turns round
  and walks out to the right.
- Reduced motion: no reactions.

## Approaches
1 (chosen) per-section reactions; 2 page-wide flying plane (built, rejected
by Jeb on review); 2b globe travelling too (rejected earlier).

## Design
- Pure mapping functions in `src/lib/reactions.js` (unit-tested):
  `departure(p)` → offsets for globe and plane; `foxEntry(p, direction)` →
  x offset, walking flag, facing.
- `src/hooks/useScrollProgress.js`: a ScrollTrigger on a given element/range
  that writes `{ progress, direction }` into a ref (no re-renders), skipped
  under reduced motion; the models read the ref in `useFrame`.
- Contact exposes the fox's displayed animation as `data-fox-anim` (tests).
