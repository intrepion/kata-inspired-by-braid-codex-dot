# Authored coverage

With Node 24, run:

```sh
npm ci --prefix tools/coverage --ignore-scripts --no-audit --no-fund
npm run coverage
```

The report measures all four authored game modules in src/ (audio, engine,
main and rendering), instrumenting the TypeScript before emission. It reports
line and branch-alternative counts without a threshold gate. It runs the
original engine suite plus three Node tests for the renderer and actual app
event handlers. DOM, storage, Canvas and Web Audio are test doubles; these
tests do not verify browser layout, pixels or sound output.

GitHub Pages serves the static Vite build. Local launch/preview and
arcade-metadata scripts, CSS, TypeScript declarations, assets and tests
are not part of the game coverage denominator. Existing CI is unchanged.
