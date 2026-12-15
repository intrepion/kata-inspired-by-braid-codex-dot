import assert from "node:assert/strict";
import { Engine } from "../../src/engine.ts";

export function domFixture({
  initial,
  readDenied = false,
  writeDenied = false,
} = {}) {
  const elements = new Map(),
    windowEvents = new Map(),
    documentEvents = new Map(),
    frames = [],
    tones = [];
  let stored = initial;
  const noop = () => {};
  const gradient = { addColorStop: noop };
  const context = new Proxy(
    {
      createLinearGradient: () => gradient,
      createRadialGradient: () => gradient,
    },
    { get: (object, key) => object[key] ?? noop },
  );
  function make() {
    const classes = new Set(),
      handlers = new Map();
    return {
      children: [],
      style: {},
      classList: {
        add: (k) => classes.add(k),
        remove: (k) => classes.delete(k),
        contains: (k) => classes.has(k),
        toggle(k, v) {
          if (v) classes.add(k);
          else classes.delete(k);
        },
      },
      setAttribute: noop,
      addEventListener: (k, fn) => handlers.set(k, fn),
      replaceChildren() {
        this.children = [];
      },
      append(...next) {
        this.children.push(...next);
      },
      getContext: () => context,
      click() {
        handlers.get("click")?.();
      },
    };
  }
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, make());
    return elements.get(id);
  };
  class AudioContext {
    currentTime = 0;
    destination = {};
    resume() {
      return Promise.resolve();
    }
    createGain() {
      return {
        connect: noop,
        gain: {
          setValueAtTime: noop,
          linearRampToValueAtTime: noop,
          exponentialRampToValueAtTime: noop,
        },
      };
    }
    createOscillator() {
      return {
        frequency: { value: 0 },
        connect: noop,
        start() {
          tones.push(this.frequency.value);
        },
        stop: noop,
      };
    }
  }
  Object.assign(globalThis, {
    document: {
      getElementById: element,
      createElement: make,
      querySelectorAll: () => [],
      addEventListener: (key, fn) => documentEvents.set(key, fn),
    },
    window: { addEventListener: (key, fn) => windowEvents.set(key, fn) },
    requestAnimationFrame: (fn) => frames.push(fn),
    matchMedia: () => ({ matches: true }),
    AudioContext,
    localStorage: {
      getItem() {
        if (readDenied) throw Error("read denied");
        return stored;
      },
      setItem(_, value) {
        if (writeDenied) throw Error("write denied");
        stored = value;
      },
    },
  });
  Object.defineProperty(globalThis, "performance", {
    value: { now: () => 0 },
    configurable: true,
  });
  let now = 0;
  return {
    element,
    tones,
    button: () => element("overlay").children.at(-1),
    key: (code, down = true) =>
      documentEvents.get(down ? "keydown" : "keyup")({
        code,
        preventDefault: noop,
      }),
    blur: () => windowEvents.get("blur")(),
    hide: () => {
      document.hidden = true;
      documentEvents.get("visibilitychange")();
    },
    tick(n = 1) {
      for (let i = 0; i < n; i++) {
        const frame = frames.shift();
        assert.ok(frame);
        frame((now += 17));
      }
    },
    saved() {
      windowEvents.get("pagehide")();
      const engine = Engine.restore(stored);
      assert.ok(engine);
      return engine;
    },
  };
}
