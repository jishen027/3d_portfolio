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

/**
 * Where the plane is at orbit angle θ. `scene`: { plane, earth, earthRadius,
 * reach } — the Hero's world positions, the globe's radius, and how far out
 * the orbit swings in globe radii (default 2.4; narrower on portrait phones,
 * where the globe nearly fills the width). The orbit runs round the equator:
 * out to the right and behind on the way down, back via the left.
 * Returns position, `size` (scale factor: the on-screen size shrinks only a
 * little with distance), `heading` (continuous, along the direction of
 * travel) and `attract` (cursor attraction, only near the front).
 */
export function orbitPose(theta, scene) {
  const { plane, earth, earthRadius } = scene;
  const across = (earthRadius * (scene.reach ?? 2.4)) / 1.3; // side() peaks at ≈1.3
  const depth = plane.z - earth.z; // front of the orbit is the Hero spot
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  // Sideways reach grows with distance from the front (× (1 − cos θ)): it
  // first flies away into the scene, then swings round the globe. Near the
  // camera any sideways move would throw it off a narrow screen.
  const side = s * (1 - c);
  const dSide = c * (1 - c) + s * s;

  const pos = {
    x: earth.x + across * side,
    // At the Hero spot's height in front, the globe's equator elsewhere.
    y: plane.y + (earth.y - plane.y) * Math.min(1, 1 - c),
    z: earth.z + depth * c,
  };
  const tangent = { x: across * dSide, z: -depth * s };
  let heading = headingOf(tangent);
  // Unwrap to stay continuous as θ keeps growing (one turn per orbit).
  heading += TAU * Math.round((theta + Math.PI - heading) / TAU);

  return {
    ...pos,
    size: ((CAMERA_Z - pos.z) / (CAMERA_Z - plane.z)) ** (1 - PERSPECTIVE),
    heading,
    attract: Math.max(0, c) ** 2,
  };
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
