---
"@skinpricer/sdk": minor
---

`prices.latestAll()` takes `include: "priceLevels"`, which adds the optional `priceSince`, `previousPrice` and `previousPriceSince` to every `markets[]` and `buyOrders[]` quote of the all-item snapshot. `LatestPriceAskPoint` and `LatestPriceBidPoint` extend `PriceLevel`. Each field is absent when unknown, and always absent without `include`. The body with price levels has its own `ETag`, so keep one `ifNoneMatch` value per currency and `include`. The snapshot's `bestAsk` and `bestBid` do not carry these fields.
