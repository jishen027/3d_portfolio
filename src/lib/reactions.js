// How the 3D models react to section transitions, as pure functions of the
// transition's scroll progress (0…1).

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t); // power1.out

const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return {
    x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
    z: a * p0.z + b * p1.z + c * p2.z + d * p3.z,
  };
}

function bezierTangent(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const f = (k) => 3 * u * u * (p1[k] - p0[k]) + 6 * u * t * (p2[k] - p1[k]) + 3 * t * t * (p3[k] - p2[k]);
  return { x: f("x"), y: f("y"), z: f("z") };
}

// Model axes: rotation.y = 0 points the nose (plane) / head (fox) at the
// camera (+z) and π/2 to the right (+x), so a heading is atan2(dx, dz).
const headingOf = (v) => Math.atan2(v.x, v.z);

// The departure finishes by this fraction of Home → About: after that the
// hero is mostly covered by About.
const DEPART_BY = 0.6;

/**
 * Home → About: the globe spins faster and recedes a little; the plane swings
 * round the side (or over the top) of the globe and disappears behind it.
 * `scene` holds the Hero's world positions: { plane, earth, earthRadius,
 * swing: "side" | "over" }.
 * Returns the plane's world position and heading, globe offsets, and
 * `attract` (scales the cursor attraction).
 */
export function departure(p, scene) {
  const t = clamp01(p / DEPART_BY);
  const s = smooth(t);
  const R = scene.earthRadius;

  const earthZ = -8 * s;
  const earthY = 1.5 * s;
  const centre = add(scene.earth, { x: 0, y: 1.5, z: -8 }); // where the globe ends up

  // "side": out to the right and round the globe's side (wide screens);
  // "over": up and over the top (portrait phones, where the globe fills the
  // width and a sideways swing would leave the screen).
  const over = scene.swing === "over";
  const p0 = scene.plane;
  const p1 = over ? add(p0, { x: 1.5, y: 9, z: -10 }) : add(p0, { x: 14, y: 3, z: -10 });
  const p2 = over
    ? add(centre, { x: R * 0.15, y: R * 1.6, z: R * 0.2 })
    : add(centre, { x: R * 1.6, y: R * 0.3, z: R * 0.2 });
  const p3 = add(centre, { x: R * 0.1, y: R * 0.15, z: -R * 1.6 });

  return {
    plane: bezier(p0, p1, p2, p3, s),
    // The path turns from heading right (≈ +π/2) to heading away (≈ π) and
    // beyond; keep it in 0…2π so it never wraps round at ±π.
    heading: (headingOf(bezierTangent(p0, p1, p2, p3, Math.max(s, 0.001))) + 2 * Math.PI) % (2 * Math.PI),
    bank: -0.6 * smooth(Math.min(1, t * 2)),
    earthSpin: 0.04 * t,
    earthZ,
    earthY,
    attract: 1 - t,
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
