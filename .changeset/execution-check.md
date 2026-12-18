---
"@skinpricer/sdk": minor
---

Add `execution.check({ game, fills })` for `POST /v2/execution-check` (Pro and Enterprise), which scores 1 to 2,000 of your own buy and sell fills against the 10-minute bucket that holds each one. Each result gives the bucket's `bestAsk`, `bestBid` with `netCents`, the fill venue's `venueQuote`, `venuesInBucket` and the `saleMedian` within an hour either side, and scores the fill as `vsBestBps` and `vsSaleMedianBps`. A fill that cannot be scored has null scores and an `unscoredReason`. `totals` sums each venue and side. A request costs 15 rate-limit units per started 100 fills. New exported types: `ExecutionResource`, `ExecutionCheckParams`, `ExecutionFill`, `ExecutionFillPrice`, `ExecutionSide`, `ExecutionCheckResponse`, `ExecutionCheckResult`, `ExecutionCheckTotals`, `ExecutionBestAsk`, `ExecutionBestBid`, `ExecutionVenueQuote`, `ExecutionSaleMedian` and `ExecutionUnscoredReason`.
