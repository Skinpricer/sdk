---
"@skinpricer/sdk": minor
---

Add the change feed of `GET /v2/prices/latest`. `prices.changes({ game, since })` reads `GET /v2/prices/latest/changes`, `prices.stream()` opens the WebSocket at `/v2/prices/stream`, and `prices.mirror({ game })` returns a `LatestPricesMirror`: a local copy of the snapshot that `sync()` brings up to date over HTTP and `stream()` keeps current over the WebSocket. The mirror resumes from the last applied link after a disconnect, loads a new snapshot after a reset, skips links it already applied, and takes the `markets`, `items`, `sides` and `best` filters. The client config takes `webSocket` for runtimes without a global `WebSocket`, such as Node.js before 22.
