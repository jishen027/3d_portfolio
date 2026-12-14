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
const LANDED = { rx: 0.25, ry: 2.4, rz: 0 };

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
export const POSES = {
  desktop: {
    hero: { x: 0, y: -0.29, size: 0.145, rx: 0.5, ry: 1.5, rz: 0.5 },
    climb: { x: 0.55, y: 0.5, size: 0.08, rx: 0.1, ry: 2.3, rz: -0.35 },
    park: { x: 0.82, y: -0.7, size: 0.045, rx: 0.35, ry: 1.9, rz: 0.15 },
    edgeStart: { x: -1.05, y: 0.1, size: 0.06, rx: 0.2, ry: 0.0, rz: 0.1 },
    dive: { x: 0.35, y: -0.25, size: 0.07, rx: 0.9, ry: 2.2, rz: 0.3 },
  },
  mobile: {
    hero: { x: 0, y: -0.186, size: 0.093, rx: 0.5, ry: 1.5, rz: 0.5 },
    climb: { x: 0.45, y: 0.45, size: 0.06, rx: 0.1, ry: 2.3, rz: -0.35 },
    park: { x: 0.72, y: -0.8, size: 0.045, rx: 0.35, ry: 1.9, rz: 0.15 },
    edgeStart: { x: -1.1, y: 0.1, size: 0.05, rx: 0.2, ry: 0.0, rz: 0.1 },
    dive: { x: 0.3, y: -0.3, size: 0.06, rx: 0.9, ry: 2.2, rz: 0.3 },
  },
};

export const LANDED_SIZE = { desktop: 0.06, mobile: 0.05 };
