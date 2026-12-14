import { test } from "node:test";
import assert from "node:assert/strict";
import { departure, foxEntry, FOX_OFFSTAGE } from "./reactions.js";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test("departure is a no-op at the top of the page", () => {
  const d = departure(0);
  for (const v of Object.values(d)) near(v, v === d.attract ? 1 : 0);
  near(d.attract, 1);
});

test("departure: globe spins faster and recedes, plane leaves up and right", () => {
  const d = departure(1);
  assert.ok(d.earthSpin > 0.02, "extra spin per frame");
  assert.ok(d.earthZ < -15, "globe moves away");
  assert.ok(d.planeX > 5 && d.planeY > 3, "plane off to the upper right");
  assert.ok(d.planeBank < 0, "plane banks into the turn");
  near(d.attract, 0);
});

test("departure completes in the first 60% (the hero is covered after that)", () => {
  assert.deepEqual(departure(0.6), departure(1));
  assert.ok(departure(0.25).planeX > 1.5, "plane clearly on its way a quarter in");
});

test("departure is monotonic and clamps", () => {
  let prev = departure(0);
  for (let i = 1; i <= 100; i++) {
    const cur = departure(i / 100);
    assert.ok(cur.earthZ <= prev.earthZ && cur.planeX >= prev.planeX, `step ${i}`);
    prev = cur;
  }
  assert.deepEqual(departure(2), departure(1));
  assert.deepEqual(departure(-1), departure(0));
});

test("foxEntry walks in from off stage and stops at its spot", () => {
  const start = foxEntry(0, 1);
  near(start.x, FOX_OFFSTAGE);
  assert.equal(start.walking, false); // not on stage yet
  const mid = foxEntry(0.5, 1);
  assert.ok(mid.x > 0 && mid.x < FOX_OFFSTAGE);
  assert.equal(mid.walking, true);
  assert.equal(mid.facing, 1); // faces the way the model does (left-front)
  const end = foxEntry(1, 1);
  near(end.x, 0);
  assert.equal(end.walking, false);
});

test("foxEntry mirrors (faces right-front) when scrolling back", () => {
  const back = foxEntry(0.5, -1);
  assert.equal(back.facing, -1);
  assert.equal(back.walking, true);
  assert.equal(foxEntry(1, -1).facing, 1); // standing at its spot: normal facing
});
