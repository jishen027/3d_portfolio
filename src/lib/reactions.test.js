import { test } from "node:test";
import assert from "node:assert/strict";
import { orbitTarget, stepOrbit, orbitPose, earthSpin, foxEntry, FOX_START, FOX_STRIDE, foxWalkTime, HOLD } from "./reactions.js";

const TAU = 2 * Math.PI;
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);
const mod = (a) => ((a % TAU) + TAU) % TAU;
const angDist = (a, b) => { const d = mod(a - b); return Math.min(d, TAU - d); };

// Hero placements (camera at z = 5), with sizes measured in the browser: the
// globe's radius is 9.25 × its scale, the plane's outermost point (propeller included) ≈1.2 × its scale.
// Desktop: plane [0,-2,-4] scale 2, globe [0,-6.5,-43] scale 2.5;
// mobile: plane [0,-1,-2] scale 1, globe scale 2.
const desktop = { plane: { x: 0, y: -2, z: -4 }, earth: { x: 0, y: -6.5, z: -43 }, earthRadius: 9.25 * 2.5, planeRadius: 1.2 * 2 };
const mobile = { plane: { x: 0, y: -1, z: -2 }, earth: { x: 0, y: -6.5, z: -43 }, earthRadius: 9.25 * 2, planeRadius: 1.2 * 1 };

// Home → About progress runs over the hold (HOLD screens, page still) plus
// the one screen in which About slides in.
const atHoldEnd = HOLD / (HOLD + 1);
const atCovered = (HOLD + 0.6) / (HOLD + 1); // About covers most of the Hero by then

test("orbitTarget: half way round (beside the globe) by the end of the hold", () => {
  assert.ok(HOLD >= 0.4 && HOLD <= 1, `hold of ${HOLD} screens`);
  near(orbitTarget(0, 1), 0);
  near(orbitTarget(atHoldEnd, 1), Math.PI / 2, 1e-9);
});

test("orbitTarget: behind the globe before About covers the Hero", () => {
  near(orbitTarget(atCovered, 1), Math.PI, 1e-9);
  near(orbitTarget(1, 1), Math.PI);
  // scrolling back up aims for the front the other way round (π → 2π)
  near(orbitTarget(1, -1), Math.PI);
  near(orbitTarget(0.3, -1), TAU - orbitTarget(0.3, 1));
  near(mod(orbitTarget(0, -1)), 0);
});

test("orbitTarget keeps moving through the end of the hold (no stop beside the globe)", () => {
  const d = 0.01;
  const before = orbitTarget(atHoldEnd, 1) - orbitTarget(atHoldEnd - d, 1);
  const after = orbitTarget(atHoldEnd + d, 1) - orbitTarget(atHoldEnd, 1);
  assert.ok(before > 0.02 && after > 0.02, `speed around the hold's end: ${before}, ${after}`);
});

test("stepOrbit only ever moves forward", () => {
  let th = 0;
  const targets = [0.5, 1.2, Math.PI, 3.5, 4.5, TAU, 0.2, 0.1 /* slightly behind */];
  for (const tg of targets) {
    for (let i = 0; i < 30; i++) {
      const next = stepOrbit(th, tg, 1 / 60);
      assert.ok(next >= th, `went backwards: ${th} → ${next}`);
      th = next;
    }
  }
});

test("stepOrbit ignores a target just behind (no accidental extra loop)", () => {
  const th = 1.0;
  near(stepOrbit(th, 0.95, 1 / 60), th);
});

test("down then up completes a full circle through the other side", () => {
  let th = 0;
  const xs = [];
  const run = (p, dir) => {
    for (let i = 0; i < 40; i++) {
      th = stepOrbit(th, orbitTarget(p, dir), 1 / 60);
      xs.push(orbitPose(th, desktop).x);
    }
  };
  for (let p = 0; p <= 1.0001; p += 0.05) run(p, 1);
  assert.ok(angDist(th, Math.PI) < 0.05, `behind after scrolling down, got ${mod(th)}`);
  const xDown = Math.max(...xs);
  xs.length = 0;
  for (let p = 1; p >= -0.0001; p -= 0.05) run(Math.max(0, p), -1);
  assert.ok(angDist(th, 0) < 0.05, `front after scrolling back, got ${mod(th)}`);
  assert.ok(th > Math.PI * 1.9, "went all the way round");
  assert.ok(xDown > 20 && Math.min(...xs) < -20, "out on the right, back on the left");
});

test("orbitPose: front is the Hero spot, back is hidden behind the globe", () => {
  const f = orbitPose(0, desktop);
  near(f.x, desktop.plane.x); near(f.y, desktop.plane.y); near(f.z, desktop.plane.z);
  near(f.size, 1);
  near(f.attract, 1);
  const b = orbitPose(Math.PI, desktop);
  assert.ok(b.z < desktop.earth.z - desktop.earthRadius, "behind the far side");
  const ang = (q) => ({ x: q.x / (5 - q.z), y: q.y / (5 - q.z) });
  const c = ang(desktop.earth), a = ang(b);
  assert.ok(Math.hypot(a.x - c.x, a.y - c.y) < (desktop.earthRadius / (5 - desktop.earth.z)) * 0.8, "inside the silhouette");
  near(b.attract, 0);
});

test("orbitPose: farther looks a little smaller, never much smaller", () => {
  for (const scene of [desktop, mobile]) {
    let min = 1;
    for (let i = 0; i <= 64; i++) {
      const q = orbitPose((i / 64) * TAU, scene);
      // on-screen size relative to the Hero spot
      const apparent = (q.size * (5 - scene.plane.z)) / (5 - q.z);
      assert.ok(apparent <= 1 + 1e-9, "never bigger than at the front");
      min = Math.min(min, apparent);
    }
    assert.ok(min > 0.6 && min < 0.85, `shrinks a little (to ${min.toFixed(2)})`);
  }
});

test("orbitPose flies round the equator", () => {
  for (const scene of [desktop, mobile]) {
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * TAU;
      if (Math.cos(th) > 0.5) continue; // near the front it rises to the Hero spot
      const q = orbitPose(th, scene);
      assert.ok(Math.abs(q.y - scene.earth.y) < scene.earthRadius * 0.25, `off the equator at ${th.toFixed(2)}`);
    }
  }
});

const gapToSurface = (q, scene) =>
  Math.hypot(q.x - scene.earth.x, q.y - scene.earth.y, q.z - scene.earth.z) - scene.earthRadius - scene.planeRadius * q.size;

test("orbitPose never touches the globe (plane's own size included)", () => {
  for (const scene of [desktop, mobile]) {
    for (let i = 0; i <= 512; i++) {
      const th = (i / 512) * TAU;
      const gap = gapToSurface(orbitPose(th, scene), scene);
      assert.ok(gap > 0.3, `touches the globe at θ=${th.toFixed(2)}: gap ${gap.toFixed(2)}`);
    }
  }
});

test("orbitPose hugs the globe soon after leaving the Hero spot, all the way round", () => {
  for (const scene of [desktop, mobile]) {
    for (let i = 0; i <= 64; i++) {
      const th = 0.9 + (i / 64) * (TAU - 1.8); // from soon after the front, round the back, until it closes on the front again
      const gap = gapToSurface(orbitPose(th, scene), scene);
      assert.ok(gap < 1.5, `too far from the globe at θ=${th.toFixed(2)}: gap ${gap.toFixed(2)}`);
    }
  }
});

test("orbitPose stays on screen on desktop (until it is behind the globe)", () => {
  const half = Math.tan((75 * Math.PI) / 360) * 1.6;
  for (let i = 0; i <= 64; i++) {
    const th = (i / 64) * TAU;
    if (Math.cos(th) < -0.3) continue;
    const q = orbitPose(th, desktop);
    assert.ok(Math.abs(q.x) / (5 - q.z) < half * 0.92, `off screen at ${th.toFixed(2)}`);
  }
});

test("orbitPose heading: right-and-away as it leaves, continuous all the way round", () => {
  const leaving = mod(orbitPose(0.05, desktop).heading);
  assert.ok(leaving > Math.PI / 2 && leaving < Math.PI, `leaves between right (π/2) and away (π), got ${leaving}`);
  let prev = orbitPose(0.01, desktop).heading;
  for (let i = 1; i <= 200; i++) {
    const h = orbitPose(0.01 + (i / 200) * (TAU - 0.02), desktop).heading;
    assert.ok(Math.abs(h - prev) < 0.2, `heading jump at ${i}: ${prev} → ${h}`);
    prev = h;
  }
});

test("earthSpin speeds up the globe during Home→About", () => {
  near(earthSpin(0), 0);
  assert.ok(earthSpin(1) > 0.02);
});

test("foxEntry: a long walk without a big jump in size", () => {
  const len = Math.hypot(FOX_START.x, FOX_START.z);
  assert.ok(len > 11, `long walk (${len.toFixed(1)})`);
  assert.ok((5 - FOX_START.z) / 5 < 2.6, "starts at most ~2.5× farther than its spot");
});

test("foxWalkTime keeps the feet in step with the distance walked", () => {
  const dur = 2.5;
  near(foxWalkTime(0, dur), 0);
  near(foxWalkTime(FOX_STRIDE / 2, dur), dur / 2);
  near(foxWalkTime(FOX_STRIDE * 3 + FOX_STRIDE / 4, dur), dur / 4, 1e-9);
});

test("foxEntry walks a long diagonal from the far back right to its spot", () => {
  const s = foxEntry(0, 1);
  near(s.x, FOX_START.x); near(s.z, FOX_START.z);
  const mid = foxEntry(0.5, 1);
  assert.equal(mid.walking, true);
  assert.ok(mid.heading < 0 && mid.heading > -Math.PI / 2);
  const end = foxEntry(1, 1);
  near(end.x, 0); near(end.z, 0);
  assert.equal(end.walking, false);
});

test("foxEntry walks back into the distance when scrolling up", () => {
  const back = foxEntry(0.5, -1);
  assert.equal(back.walking, true);
  assert.ok(Math.abs(back.heading) > Math.PI / 2);
});
