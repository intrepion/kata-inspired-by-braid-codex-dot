import test from "node:test";
import assert from "node:assert/strict";
import { domFixture } from "./dom-fixture.mjs";

test("denied storage still lets a new journey play, pause and resume", async () => {
  const ui = domFixture({ readDenied: true, writeDenied: true });
  await import("../../src/main.ts");
  const notice = ui.element("notice").textContent;
  assert.match(notice, /storage unavailable/i);
  ui.button().click();
  ui.key("ArrowRight");
  ui.tick(12);
  ui.key("ArrowRight", false);
  assert.equal(ui.element("overlay").classList.contains("hidden"), true);
  ui.key("Escape");
  assert.equal(ui.button().textContent, "Resume");
  ui.key("Escape");
  assert.equal(ui.element("overlay").classList.contains("hidden"), true);
  assert.equal(ui.element("notice").textContent, notice);
  assert.match(ui.element("time-label").textContent, /0\.2 s/);
});
