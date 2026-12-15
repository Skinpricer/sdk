---
"@skinpricer/sdk": minor
---

`ValuedCopy` adds `bestMatchingBid`, the highest fresh cash bid the exact copy can fill, with `netCents` after fees and the `conditions` it requires (`phase`, `paintSeed`, `floatMin` and `floatMax`, all `null` for a bid open to any copy), and `bestMatchingBidReason` (`no_fresh_bid` or `unavailable`) when there is none. Both fields are optional, so responses without them still type-check. `AttributeType` adds `phase` and `seed`: `attributePrices.latest()` and `history()` with `markets: ["dmarket"]` and `attributes: ["phase", "seed", "float"]` return DMarket bids, and their history, that require a Doppler phase, paint seed or float range. New exported types: `BestMatchingBid`, `BestMatchingBidReason` and `MatchingBidConditions`.
