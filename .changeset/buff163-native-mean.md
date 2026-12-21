---
"@skinpricer/sdk": minor
---

`buff163.latest()`, `latestEach()` and `latestAll()` now type `avgAskOriginalPriceCents` on each bucket. It gives the same mean as `avgAskCents` in CNY fen, or `null` when no native mean was recorded.
