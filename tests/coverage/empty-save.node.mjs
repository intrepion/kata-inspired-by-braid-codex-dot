import test from "node:test";
import assert from "node:assert/strict";
import { Audio } from "../../src/audio.ts";
import { domFixture } from "./dom-fixture.mjs";

test("a first visit leaves the introduction intact and sounds stay muted until enabled", async () => {
  const ui = domFixture();
  await import("../../src/main.ts");
  assert.equal(ui.button().textContent, "Enter the garden");
  assert.equal(ui.element("notice").textContent, undefined);
  ui.key("Escape");
  assert.equal(ui.button().textContent, "Enter the garden");
  const sound = new Audio();
  sound.tone(392);
  assert.deepEqual(ui.tones, []);
  ui.button().click();
  assert.equal(ui.saved().index, 0);
  assert.equal(ui.saved().complete, false);
});
