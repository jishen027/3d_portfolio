// How the 3D models react to section transitions, as pure functions.

const TAU = 2 * Math.PI;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t); // power1.out
const mod = (a) => ((a % TAU) + TAU) % TAU;

// Model axes: rotation.y = 0 points the nose (plane) / head (fox) at the
// camera (+z) and π/2 to the right (+x), so a heading is atan2(dx, dz).
const headingOf = (v) => Math.atan2(v.x, v.z);

/**
 * Screens of scrolling, at the end of the Hero, during which the page holds
 * still and only the 3D moves (the plane flies half way round) before About
 * starts to slide in. Home → About progress spans the hold plus one screen.
 */
export const HOLD = 0.6;

// The plane is behind the globe by the time About covers most of the Hero
// (0.6 of the slide-in); half way round at the end of the hold.
const DEPART_BY = (HOLD + 0.6) / (HOLD + 1);
const CAMERA_Z = 5; // the Hero canvas's default camera
// How much of the perspective shrink to keep (1 = full "near big, far small",
// 0 = constant size). Farther still looks a little smaller.
const PERSPECTIVE = 0.15;

/** Extra globe spin per frame during Home → About. */
export const earthSpin = (p) => 0.04 * clamp01(p / DEPART_BY);

/**
 * The plane orbits the globe. Its angle θ only ever increases: 0 is its Hero
 * spot in front of the globe, π is behind it.
 *
 * Target angle for the Home → About progress `p`: scrolling down it heads
 * round one side to the back (0 → π); scrolling up it carries on round the
 * other side to the front (π → 2π), so it never flies backwards.
 */
export function orbitTarget(p, direction = 1) {
  // Remap time so the midpoint (beside the globe) lands exactly at the end of
  // the hold, then ease the whole trip; it never stops half way.
  const t = clamp01(p / DEPART_BY);
  const mid = HOLD / (HOLD + 1) / DEPART_BY;
  const s = smooth(t < mid ? (0.5 * t) / mid : 0.5 + (0.5 * (t - mid)) / (1 - mid));
  return direction < 0 ? TAU - Math.PI * s : Math.PI * s;
}

// How far behind the plane a target may be before it counts as "behind"
// (then it waits instead of looping all the way round), and its top speed.
const BEHIND = 0.3;
const MAX_SPEED = 4; // radians per second

/** Advance θ towards the target angle, forwards only. */
export function stepOrbit(theta, target, dt) {
  const ahead = mod(target - theta);
  if (ahead > TAU - BEHIND) return theta;
  return theta + Math.min(ahead * Math.min(1, 6 * dt), MAX_SPEED * dt);
}

// Gap kept between the plane's outermost point and the globe's surface while
// it hugs the globe (world units).
const HUG_GAP = 1.0; // includes the globe's cursor drift (≤0.8)
// How quickly it closes in from its Hero spot to hugging the globe: its
// distance from the globe's centre blends from the Hero spot's to the hugging
// one with weight ((1 + cos θ) / 2)^HUG_EASE.
const HUG_EASE = 20;

function orbitPoint(theta, scene) {
  const { plane, earth, earthRadius } = scene;
  const planeRadius = scene.planeRadius ?? 0;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const front = plane.z - earth.z; // the Hero spot's distance in front of the globe
  const w = ((1 + c) / 2) ** HUG_EASE;
  const y = plane.y + (earth.y - plane.y) * Math.min(1, 1 - c); // equator away from the front
  const sizeAt = (z) => ((CAMERA_Z - z) / (CAMERA_Z - plane.z)) ** (1 - PERSPECTIVE);

  // The plane's size depends on its depth, which depends on the hugging
  // distance: a few fixed-point steps settle it.
  let d = front;
  for (let i = 0; i < 6; i++) {
    const z = earth.z + d * c;
    const dy = y - earth.y;
    const hug = Math.sqrt(Math.max(0, (earthRadius + planeRadius * sizeAt(z) + HUG_GAP) ** 2 - dy * dy));
    d = hug + (front - hug) * w;
  }
  const z = earth.z + d * c;
  return { x: earth.x + d * s, y, z, size: sizeAt(z) };
}

/**
 * Where the plane is at orbit angle θ. `scene`: { plane, earth, earthRadius,
 * planeRadius } — the Hero's world positions and the globe's and plane's
 * radii (measured from the models: 9.25 and ≈1.2 × their scales, the
 * plane's including its spinning propeller).
 * From its Hero spot it closes in on the globe and then hugs it round the
 * equator, HUG_GAP clear of the surface: out to the right and behind on the
 * way down, back via the left. On a portrait phone the globe is wider than
 * the screen, so the plane passes beyond the edges at the sides.
 * Returns position, `size` (scale factor: the on-screen size shrinks only a
 * little with distance), `heading` (continuous, along the direction of
 * travel) and `attract` (cursor attraction, only near the front).
 */
export function orbitPose(theta, scene) {
  const p = orbitPoint(theta, scene);
  const e = 1e-4;
  const a = orbitPoint(theta - e, scene);
  const b = orbitPoint(theta + e, scene);
  let heading = headingOf({ x: b.x - a.x, z: b.z - a.z });
  // Unwrap to stay continuous as θ keeps growing (one turn per orbit).
  heading += TAU * Math.round((theta + Math.PI / 2 - heading) / TAU);
  return { ...p, heading, attract: Math.max(0, Math.cos(theta)) ** 2 };
}

/** Where the fox starts its walk, relative to its spot (back right). */
export const FOX_START = { x: 10, z: -7 };

/**
 * World distance the fox covers in one cycle of its `walk` clip. Tuned in the
 * browser by minimising how far a planted foot slides (1.8 was best; the
 * clip's own feet don't plant cleanly, so some slide remains). Driving the
 * clip by distance walked keeps the steps in time with the movement.
 */
export const FOX_STRIDE = 1.8;

/** Walk-clip time for a total distance walked, so steps match the ground. */
export const foxWalkTime = (distance, duration) =>
  (((distance / FOX_STRIDE) % 1) + 1) % 1 * duration;

/**
 * Fox walk-in: from far back right diagonally forward to its spot.
 * `direction` is 1 scrolling down (walks in) and −1 scrolling up (walks back
 * into the distance). Returns offsets from its spot, whether it is walking,
 * and the heading to face while walking.
 */
export function foxEntry(p, direction = 1) {
  const t = clamp01(p);
  const u = easeOut(t);
  const walking = t > 0.001 && t < 0.999;
  const towards = { x: -FOX_START.x, z: -FOX_START.z }; // walking in
  const heading = direction < 0 ? headingOf({ x: -towards.x, z: -towards.z }) : headingOf(towards);
  return {
    x: FOX_START.x * (1 - u),
    z: FOX_START.z * (1 - u),
    walking,
    heading,
  };
}
