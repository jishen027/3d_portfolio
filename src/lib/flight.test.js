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
