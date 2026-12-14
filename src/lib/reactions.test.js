import { test } from "node:test";
import assert from "node:assert/strict";
import { departure, foxEntry, FOX_START } from "./reactions.js";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// Desktop Hero placement: plane [0,-2,-4], globe [0,-6.5,-43], globe radius ≈ 16.
const scene = { plane: { x: 0, y: -2, z: -4 }, earth: { x: 0, y: -6.5, z: -43 }, earthRadius: 16 };

test("departure starts where the plane is, with full cursor attraction", () => {
  const d = departure(0, scene);
  near(dist(d.plane, scene.plane), 0);
  near(d.attract, 1);
  near(d.earthSpin, 0);
  near(d.earthZ, 0);
});

test("departure ends with the plane hidden behind the globe", () => {
  const d = departure(1, scene);
  const centre = { x: scene.earth.x, y: scene.earth.y + d.earthY, z: scene.earth.z + d.earthZ };
  assert.ok(d.plane.z < centre.z - scene.earthRadius, "behind the globe's far side");
  // seen from the camera (z = 5), it sits inside the globe's silhouette
  const ang = (p) => ({ x: p.x / (5 - p.z), y: p.y / (5 - p.z) });
  const r = scene.earthRadius / (5 - centre.z);
  const a = ang(d.plane), c = ang(centre);
  assert.ok(Math.hypot(a.x - c.x, a.y - c.y) < r * 0.8, "inside the silhouette");
  assert.ok(d.earthSpin > 0.02, "globe spins faster");
  assert.ok(d.earthZ < 0 && d.earthZ > -15, "globe recedes, but stays big enough to hide behind");
  near(d.attract, 0);
});

test("departure swings out to the right before going behind", () => {
  const xs = Array.from({ length: 21 }, (_, i) => departure(i / 20, scene).plane.x);
  assert.ok(Math.max(...xs) > scene.earthRadius * 0.9, "passes round the side of the globe");
});

test("departure path is continuous, finishes by 60%, and clamps", () => {
  let prev = departure(0, scene).plane;
  for (let i = 1; i <= 200; i++) {
    const cur = departure(i / 200, scene).plane;
    assert.ok(dist(cur, prev) < 1.5, `jump at ${i}`);
    prev = cur;
  }
  assert.deepEqual(departure(0.6, scene), departure(1, scene));
  assert.deepEqual(departure(2, scene), departure(1, scene));
  assert.deepEqual(departure(-1, scene), departure(0, scene));
});

test("departure heading follows the path (nose right at the start, away at the end)", () => {
  const start = departure(0.001, scene).heading;
  assert.ok(start > 0.8 && start < 2.4, `starts heading right-ish, got ${start}`);
  const end = Math.abs(departure(0.59, scene).heading);
  assert.ok(end > 2.0, `ends heading away from the camera, got ${end}`);
});

test("departure heading never wraps round (no sudden full turn)", () => {
  let prev = departure(0.001, scene).heading;
  for (let i = 1; i <= 120; i++) {
    const cur = departure(i / 200, scene).heading;
    assert.ok(Math.abs(cur - prev) < 0.3, `heading jumps at ${i}: ${prev} → ${cur}`);
    prev = cur;
  }
});

// Mobile Hero placement: plane [0,-1,-2], globe [0,-6.5,-43] at scale 2; a
// portrait screen (aspect ≈ 0.46) leaves no room beside the globe.
const mobile = { plane: { x: 0, y: -1, z: -2 }, earth: { x: 0, y: -6.5, z: -43 }, earthRadius: 12.8, swing: "over" };

test("departure on a narrow screen goes over the top, staying on screen, then behind", () => {
  const halfW = Math.tan((75 * Math.PI) / 360) * 0.46; // visible half-width per unit of depth
  let maxY = -Infinity;
  for (let i = 0; i <= 60; i++) {
    const pl = departure(i / 100, mobile).plane;
    assert.ok(Math.abs(pl.x) / (5 - pl.z) < halfW * 0.9, `off screen sideways at ${i}`);
    maxY = Math.max(maxY, pl.y);
  }
  assert.ok(maxY > mobile.earth.y + mobile.earthRadius * 0.9, "passes over the top of the globe");
  const d = departure(1, mobile);
  assert.ok(d.plane.z < mobile.earth.z + d.earthZ - mobile.earthRadius, "ends behind the globe");
});

test("foxEntry walks a long diagonal from the far back right to its spot", () => {
  const s = foxEntry(0, 1);
  near(s.x, FOX_START.x); near(s.z, FOX_START.z);
  assert.ok(Math.hypot(FOX_START.x, FOX_START.z) > 15, "long walk");
  const mid = foxEntry(0.5, 1);
  assert.equal(mid.walking, true);
  assert.ok(mid.heading < 0 && mid.heading > -Math.PI / 2, `heads forward-left, got ${mid.heading}`);
  const end = foxEntry(1, 1);
  near(end.x, 0); near(end.z, 0);
  assert.equal(end.walking, false);
});

test("foxEntry walks back into the distance when scrolling up", () => {
  const back = foxEntry(0.5, -1);
  assert.equal(back.walking, true);
  assert.ok(Math.abs(back.heading) > Math.PI / 2, `faces away, got ${back.heading}`);
  assert.equal(foxEntry(1, -1).walking, false);
});
