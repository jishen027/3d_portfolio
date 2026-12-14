import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleSize, screenToWorld, mixPose, rectToPose, POSES } from "./flight.js";

const near = (a, b, eps = 0.001) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test("visibleSize matches the perspective frustum", () => {
  const s = visibleSize(75, 5, 2);
  near(s.height, 7.673);
  near(s.width, 15.346);
});

test("screenToWorld maps normalised viewport coords to world units", () => {
  assert.deepEqual(screenToWorld(1, -1, { width: 10, height: 6 }), { x: 5, y: -3 });
  assert.deepEqual(screenToWorld(0, 0, { width: 10, height: 6 }), { x: 0, y: 0 });
});

test("mixPose interpolates every field and clamps t", () => {
  const a = { x: 0, y: 0, size: 0.1, rx: 0, ry: 0, rz: 0 };
  const b = { x: 1, y: -1, size: 0.3, rx: 1, ry: 2, rz: 3 };
  assert.deepEqual(mixPose(a, b, 0), a);
  assert.deepEqual(mixPose(a, b, 1), b);
  const h = mixPose(a, b, 0.5);
  near(h.x, 0.5); near(h.y, -0.5); near(h.size, 0.2); near(h.rz, 1.5);
  assert.deepEqual(mixPose(a, b, 1.5), b);
});

test("rectToPose centres on the rect's landing spot", () => {
  const p = rectToPose({ left: 100, top: 200, width: 400, height: 400 }, { width: 1000, height: 800 }, 0.1);
  near(p.x, -0.56);
  near(p.y, 0.15);
  near(p.size, 0.1);
});

test("POSES define every key for both breakpoints", () => {
  for (const bp of ["desktop", "mobile"]) {
    for (const k of ["hero", "climb", "park", "edgeStart", "dive"]) {
      const p = POSES[bp][k];
      for (const f of ["x", "y", "size", "rx", "ry", "rz"]) assert.equal(typeof p[f], "number", `${bp}.${k}.${f}`);
    }
  }
});

import { flightState, wipeX } from "./flight.js";

const P = POSES.desktop;
const poseNear = (a, b, eps = 0.002) => {
  for (const f of ["x", "y", "size", "rx", "ry", "rz"]) near(a[f], b[f], eps);
};

test("flightState: top of the page is the hero pose with full cursor attraction", () => {
  const s = flightState([0, 0, 0], P);
  poseNear(s.pose, P.hero);
  assert.equal(s.attract, 1); assert.equal(s.park, 0); assert.equal(s.land, 0);
});

test("flightState: Home→About climbs then parks", () => {
  poseNear(flightState([0.4, 0, 0], P).pose, P.climb);
  const end = flightState([1, 0, 0], P);
  poseNear(end.pose, P.park);
  assert.equal(end.attract, 0); assert.equal(end.park, 1);
});

test("flightState: About→Projects leaves right, re-enters left and rides the wipe edge", () => {
  assert.ok(flightState([1, 0.18, 0], P).pose.x > 1.05, "off screen right");
  assert.ok(flightState([1, 0.21, 0], P).pose.x < -1.05, "off screen left");
  for (const t of [0.4, 0.5, 0.8]) near(flightState([1, t, 0], P).pose.x, wipeX(t));
  poseNear(flightState([1, 1, 0], P).pose, P.park);
  near(flightState([1, 0, 0], P).pose.x, P.park.x);
});

test("flightState: Projects→Contact dives then lands", () => {
  const mid = flightState([1, 1, 0.5], P);
  poseNear(mid.pose, P.dive); assert.equal(mid.land, 0);
  assert.equal(flightState([1, 1, 1], P).land, 1);
});

test("flightState: later boundaries win regardless of the others' values", () => {
  // scrolling back up: boundary 0 already reset while 2 still reports progress
  poseNear(flightState([0, 0, 0.25], P).pose, flightState([1, 1, 0.25], P).pose);
});

test("flightState: the hop from the end of the ride to the parking spot is short", () => {
  const a = flightState([1, 0.85, 0], P).pose;
  assert.ok(Math.abs(a.y - P.park.y) < 0.15, `ride ends at y ${a.y}, park ${P.park.y}`);
});

test("flightState is continuous across a fine sweep of all boundaries", () => {
  let prev = flightState([0, 0, 0], P).pose;
  for (let k = 0; k < 3; k++) {
    for (let i = 1; i <= 200; i++) {
      const p = [0, 0, 0].map((_, j) => (j < k ? 1 : j === k ? i / 200 : 0));
      const cur = flightState(p, P).pose;
      // A jump is only visible when both positions are on screen.
      const onScreen = (q) => Math.abs(q.x) <= 1.05 && Math.abs(q.y) <= 1.05;
      if (onScreen(cur) && onScreen(prev)) {
        assert.ok(Math.abs(cur.x - prev.x) < 0.05 && Math.abs(cur.y - prev.y) < 0.05, `jump at boundary ${k} step ${i}`);
      }
      prev = cur;
    }
  }
});
