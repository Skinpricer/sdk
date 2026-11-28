---
"@skinpricer/sdk": minor
---

Current price `markets[]`, `buyOrders[]`, `bestAsk` and `bestBid`, and NBBO `bestAsk` and `bestBid`, add the optional `priceSince`, `previousPrice` and `previousPriceSince`: when the current price was first observed on that market and side, and the price level before it. Current price `markets[]` are typed as `MarketAskPricePoint`, which adds the optional `secondBestPrice` and `listingsWithin2Percent` the API sends for CS2 `swapgg` and `itrade` asks. Each field is absent when unknown. The all-item snapshot's `bestAsk` and `bestBid` are typed as `LatestBestPrice`, which does not have these fields. New exported types: `PriceLevel`, `MarketAskPricePoint` and `LatestBestPrice`.
