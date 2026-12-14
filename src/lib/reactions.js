// How the 3D models react to section transitions, as pure functions.

const TAU = 2 * Math.PI;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t); // power1.out
const mod = (a) => ((a % TAU) + TAU) % TAU;

// Model axes: rotation.y = 0 points the nose (plane) / head (fox) at the
// camera (+z) and π/2 to the right (+x), so a heading is atan2(dx, dz).
const headingOf = (v) => Math.atan2(v.x, v.z);

// Home → About is done by this fraction of the transition: after that the
// Hero is mostly covered by About.
const DEPART_BY = 0.6;
const CAMERA_Z = 5; // the Hero canvas's default camera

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
  const s = smooth(clamp01(p / DEPART_BY));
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
 * tilt } — the Hero's world positions, the globe's radius, and the orbit's
 * tilt from horizontal (0 on wide screens: out right, back via the left;
 * steeper on portrait phones, where there is no room beside the globe).
 * Returns position, `size` (scale factor that keeps its on-screen size
 * constant), `heading` (continuous, along the direction of travel) and
 * `attract` (cursor attraction, only near the front).
 */
export function orbitPose(theta, scene) {
  const { plane, earth, earthRadius } = scene;
  const across = (earthRadius * 2.4) / 1.3; // side() peaks at ≈1.3; clears the globe with the plane's wings
  const depth = plane.z - earth.z; // front of the orbit is the Hero spot
  const ux = Math.cos(scene.tilt ?? 0);
  const uy = Math.sin(scene.tilt ?? 0);
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  // Sideways reach grows with distance from the front (× (1 − cos θ)): it
  // first flies away into the scene, then swings round the globe. Near the
  // camera any sideways move would throw it off a narrow screen.
  const side = s * (1 - c);
  const dSide = c * (1 - c) + s * s;

  const pos = {
    x: earth.x + across * side * ux,
    // Centre the orbit's height on the plane at the front, on the globe behind.
    y: plane.y + (earth.y - plane.y) * ((1 - c) / 2) + across * side * uy,
    z: earth.z + depth * c,
  };
  const tangent = { x: across * dSide * ux, z: -depth * s };
  let heading = headingOf(tangent);
  // Unwrap to stay continuous as θ keeps growing (one turn per orbit).
  heading += TAU * Math.round((theta + Math.PI - heading) / TAU);

  return {
    ...pos,
    size: (CAMERA_Z - pos.z) / (CAMERA_Z - plane.z),
    heading,
    attract: Math.max(0, c) ** 2,
  };
}

/** Where the fox starts its walk, relative to its spot (far back right). */
export const FOX_START = { x: 9, z: -14 };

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
