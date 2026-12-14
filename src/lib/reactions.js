// How the 3D models react to section transitions, as pure functions of the
// transition's scroll progress (0…1).

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t); // power1.out

/**
 * Home → About: the globe spins faster and recedes; the plane banks and flies
 * off to the upper right. Values are offsets added to the models' normal
 * motion (world units / radians / radians per frame); `attract` scales the
 * cursor attraction.
 */
// The departure finishes by this fraction of Home → About: after that the
// hero is mostly covered by About.
const DEPART_BY = 0.6;

export function departure(p) {
  const t = clamp01(p / DEPART_BY);
  const away = smooth(t);
  return {
    earthSpin: 0.04 * t,
    earthZ: -25 * away,
    earthY: 3 * away,
    planeX: 7 * away,
    planeY: 4.5 * away,
    planeZ: -3 * away,
    planeBank: -0.9 * easeOut(t),
    planePitch: -0.4 * easeOut(t),
    attract: 1 - t,
  };
}

/** World units the fox starts to the right of its spot (beyond the canvas). */
export const FOX_OFFSTAGE = 5;

/**
 * Fox walk-in. `direction` is 1 scrolling down (walks in, facing left-front
 * as the model does) and −1 scrolling up (walks out to the right). `facing` is
 * 1 for the model's own facing and −1 for its mirror image (right-front), so
 * it never shows its back.
 */
export function foxEntry(p, direction = 1) {
  const t = clamp01(p);
  const walking = t > 0.001 && t < 0.999;
  return {
    x: FOX_OFFSTAGE * (1 - easeOut(t)),
    walking,
    facing: walking && direction < 0 ? -1 : 1,
  };
}
