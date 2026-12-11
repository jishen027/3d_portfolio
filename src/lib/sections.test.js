import { test } from "node:test";
import assert from "node:assert/strict";
import { SECTIONS, sectionFromLocation } from "./sections.js";

test("SECTIONS order and paths", () => {
  assert.deepEqual(
    SECTIONS.map((s) => [s.id, s.path]),
    [["home", "/"], ["about", "/about"], ["projects", "/projects"], ["contact", "/contact"]]
  );
});

test("sectionFromLocation resolves paths, hashes and bases", () => {
  assert.equal(sectionFromLocation("/about", "", "/"), "about");
  assert.equal(sectionFromLocation("/dev/projects", "", "/dev/"), "projects");
  assert.equal(sectionFromLocation("/dev/", "#contact", "/dev/"), "contact");
  assert.equal(sectionFromLocation("/", "", "/"), null);
  assert.equal(sectionFromLocation("/dev", "", "/dev/"), null);
  assert.equal(sectionFromLocation("/nope", "", "/"), null);
  assert.equal(sectionFromLocation("/about/", "", "/"), "about");
});
