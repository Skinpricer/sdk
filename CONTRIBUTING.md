# Contributing

Run these checks before opening a pull request. Tests use one worker to keep memory
use bounded.

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm exec vitest run --coverage --maxWorkers=1 --minWorkers=1 --no-file-parallelism
pnpm build
pnpm test:dist
pnpm check:package
```

`pnpm test:dist` loads the built `dist/index.js` and `dist/index.cjs` and checks
that importing only `centsToUsd` bundles to under 1 KB. Run the tests on the lowest
supported Node.js version (18.17) and on the current LTS, because the runtimes
differ, for example in how `DecompressionStream` handles gzip data.
