---
"@skinpricer/sdk": minor
---

`status.freshness()` now types each market's `game` (`cs2` or `rust`) and `marketsWithoutData`, the markets a game should have that sent no data in the last 30 days, as `{ market, game }` entries. `overallStatus` counts each of them as stale. `markets` lists CS2 first, then Rust, each by delay ascending. New exported type: `MarketWithoutData`.
