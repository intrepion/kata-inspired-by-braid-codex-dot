import test from "node:test";
import assert from "node:assert/strict";
import { Engine } from "../../src/engine.ts";
import { domFixture } from "./dom-fixture.mjs";

test("the live loop announces amber, bell, hour advance and death, and rewind recovers the player", async () => {
  const ui = domFixture({ initial: new Engine(2).serialize() });
  await import("../../src/main.ts");
  ui.button().click();
  ui.element("sound").click();
  function whilePlaying(predicate, limit = 300) {
    for (let i = 0; i < limit; i++) {
      const state = ui.saved();
      if (predicate(state)) return state;
      ui.tick();
    }
    assert.fail("the garden did not reach the expected state");
  }
  const walk = (x) => {
    ui.key("ArrowRight");
    const state = whilePlaying((e) => e.state.player.x >= x);
    ui.key("ArrowRight", false);
    return state;
  };
  function vault(x, prize) {
    walk(x - 13);
    return whilePlaying(prize, 100);
  }
  function rewind(pit) {
    ui.key("KeyR");
    const e = whilePlaying(
      (s) => s.state.player.grounded && s.state.player.x <= pit - 15,
      200,
    );
    ui.key("KeyR", false);
    return e;
  }
  function cross([left, right]) {
    walk(left - 15);
    ui.key("ArrowRight");
    ui.key("Space");
    ui.tick();
    ui.key("Space", false);
    const e = whilePlaying(
      (s) => s.state.player.grounded && s.state.player.x >= right + 6,
    );
    ui.key("ArrowRight", false);
    return e;
  }
  assert.equal(vault(285, (e) => e.memories.has("song")).memories.size, 1);
  assert.match(ui.element("notice").textContent, /amber memory/i);
  assert.ok(ui.tones.includes(523.25));
  assert.match(ui.element("status").textContent, /Bell silent/);
  assert.equal(rewind(220).memories.size, 1);
  cross([220, 350]);
  assert.equal(vault(600, (e) => e.bell).bell, true);
  assert.match(ui.element("notice").textContent, /bell remembers/i);
  assert.ok(ui.tones.includes(392));
  assert.match(ui.element("status").textContent, /Bell awake/);
  assert.equal(rewind(530).bell, true);
  cross([530, 670]);
  ui.key("ArrowRight");
  const completed = whilePlaying((e) => e.complete);
  ui.key("ArrowRight", false);
  assert.equal(completed.index, 2);
  assert.equal(ui.button().textContent, "Enter the next hour");
  ui.blur();
  ui.hide();
  assert.equal(ui.button().textContent, "Enter the next hour");
  ui.button().click();
  assert.equal(ui.saved().index, 3);
  assert.equal(ui.saved().complete, false);
  cross([200, 330]);
  ui.key("ArrowRight");
  whilePlaying((e) => e.state.dead, 100);
  assert.match(ui.element("notice").textContent, /blue world stopped/i);
  assert.ok(ui.tones.includes(130));
  ui.key("KeyR");
  assert.equal(whilePlaying((e) => !e.state.dead, 40).state.dead, false);
  ui.key("KeyR", false);
});
