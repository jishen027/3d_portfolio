// Pure helpers for the plane that flies between sections.
//
// A Pose describes the plane in screen space so it lands on the same spot at
// any window size: x, y in −1…1 (viewport, +y up), `size` as a fraction of the
// viewport height, and Euler rotations in radians.

/** World width/height visible at `distance` from a perspective camera. */
export function visibleSize(fov, distance, aspect) {
  const height = 2 * distance * Math.tan(((fov * Math.PI) / 180) / 2);
  return { width: height * aspect, height };
}

/** Normalised viewport coords → world x/y on the plane at that distance. */
export function screenToWorld(nx, ny, size) {
  return { x: (nx * size.width) / 2, y: (ny * size.height) / 2 };
}

const FIELDS = ["x", "y", "size", "rx", "ry", "rz"];
const clamp01 = (t) => Math.min(1, Math.max(0, t));

export function mixPose(a, b, t) {
  const k = clamp01(t);
  const out = {};
  for (const f of FIELDS) out[f] = a[f] + (b[f] - a[f]) * k;
  return out;
}

// How the plane sits once it has landed beside the fox.
const LANDED = { rx: 0.25, ry: -1.2, rz: 0 };

/** Pose that puts the plane on the landing spot inside a DOM rect (px). */
export function rectToPose(rect, viewport, size) {
  const px = rect.left + rect.width * 0.3;
  const py = rect.top + rect.height * 0.35;
  return {
    x: (px / viewport.width) * 2 - 1,
    y: -((py / viewport.height) * 2 - 1),
    size,
    ...LANDED,
  };
}

// Hero values reproduce the plane's old placement in the Hero canvas
// (desktop: position [0,-2,-4], scale 2; mobile: [0,-1,-2], scale 1; camera
// fov 75 at z 5) and its old rotation (0.5, 1.5, 0.5).
// Model axes: ry = π/2 points the nose right, −π/2 left; +rz with the nose
// right pitches it up, with the nose left pitches it down.
export const POSES = {
  desktop: {
    hero: { x: 0, y: -0.29, size: 0.145, rx: 0.5, ry: 1.5, rz: 0.5 },
    climb: { x: 0.55, y: 0.5, size: 0.08, rx: 0.3, ry: 1.57, rz: 0.45 },
    park: { x: 0.82, y: -0.7, size: 0.045, rx: 0.35, ry: 1.2, rz: 0.05 },
    edgeStart: { x: -1.05, y: 0.1, size: 0.06, rx: 0.3, ry: 1.57, rz: -0.1 },
    // Projects→Contact: climb and turn round over the top right, then glide
    // down and left onto the fox.
    dive: { x: 0.62, y: 0.5, size: 0.07, rx: 0.3, ry: -1.57, rz: -0.35 },
  },
  mobile: {
    hero: { x: 0, y: -0.186, size: 0.093, rx: 0.5, ry: 1.5, rz: 0.5 },
    climb: { x: 0.45, y: 0.45, size: 0.06, rx: 0.3, ry: 1.57, rz: 0.45 },
    park: { x: 0.72, y: -0.8, size: 0.045, rx: 0.35, ry: 1.2, rz: 0.05 },
    edgeStart: { x: -1.1, y: 0.1, size: 0.05, rx: 0.3, ry: 1.57, rz: -0.1 },
    dive: { x: 0.45, y: 0.3, size: 0.06, rx: 0.3, ry: -1.57, rz: 0.25 },
  },
};

export const LANDED_SIZE = { desktop: 0.06, mobile: 0.05 };

// Eases matching GSAP's names.
const smooth = (t) => {
  const k = clamp01(t);
  return k * k * (3 - 2 * k);
};
const power1InOut = (t) => {
  const k = clamp01(t);
  return k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
};

/** Screen x of the About→Projects wipe edge at progress t (same ease as the clip). */
export const wipeX = (t) => power1InOut(t) * 2 - 1;

// Fractions of each boundary's scroll range.
const CLIMB = 0.4; // Home→About: hero → climb, then climb → park
const RIDE_IN = 0.2; // About→Projects: park → curtain edge
const RIDE_OUT = 0.85; //                 curtain edge → park
const CATCH_UP = 0.2; // re-entering from the left until it meets the edge
const OFF_RIGHT = 1.15;
const OFF_LEFT = -1.15;
const DIVE = 0.5; // Projects→Contact: park → dive, then land

/**
 * The plane's state from the scroll progress (0…1) of the three section
 * boundaries. The last boundary that has started decides, so the result does
 * not depend on the order ScrollTrigger reports progress in.
 * Returns { pose, attract (cursor follow), park (bob), land (blend to fox) }.
 */
export function flightState(progress, P) {
  let k = -1;
  for (let i = 0; i < progress.length; i++) if (progress[i] > 0) k = i;

  if (k === -1) return { pose: { ...P.hero }, attract: 1, park: 0, land: 0 };

  const t = clamp01(progress[k]);

  if (k === 0) {
    const pose =
      t < CLIMB ? mixPose(P.hero, P.climb, smooth(t / CLIMB)) : mixPose(P.climb, P.park, smooth((t - CLIMB) / (1 - CLIMB)));
    return { pose, attract: 1 - t, park: t, land: 0 };
  }

  if (k === 1) {
    // Leave off the right edge, re-enter from the left (the jump is off
    // screen) and catch up with the curtain edge, ride it, then park.
    const ride = (u) => {
      const catchUp = smooth((u - RIDE_IN) / CATCH_UP);
      return {
        ...P.edgeStart,
        x: OFF_LEFT + (wipeX(u) - OFF_LEFT) * catchUp,
        // Glide down towards the parking height along the ride, so the
        // final hop to the parking spot is short.
        y: P.edgeStart.y + (P.park.y - P.edgeStart.y) * smooth((u - RIDE_IN) / (RIDE_OUT - RIDE_IN)) + Math.sin(Math.PI * u) * 0.08,
      };
    };
    if (t < RIDE_IN) {
      const s = smooth(t / RIDE_IN);
      const exit = { ...P.park, x: OFF_RIGHT, y: P.park.y + 0.35, rz: P.park.rz - 0.3 };
      return { pose: mixPose(P.park, exit, s), attract: 0, park: 1 - s, land: 0 };
    }
    if (t <= RIDE_OUT) return { pose: ride(t), attract: 0, park: 0, land: 0 };
    const s = smooth((t - RIDE_OUT) / (1 - RIDE_OUT));
    return { pose: mixPose(ride(RIDE_OUT), P.park, s), attract: 0, park: s, land: 0 };
  }

  if (t < DIVE) {
    const s = smooth(t / DIVE);
    return { pose: mixPose(P.park, P.dive, s), attract: 0, park: 1 - s, land: 0 };
  }
  return { pose: { ...P.dive }, attract: 0, park: 0, land: smooth((t - DIVE) / (1 - DIVE)) };
}
