---
"@skinpricer/sdk": patch
---

Quote types add the fields the API already sends. Current price asks add `payWith`, `buyerCostCents` and `buyerCostStatus`, and the current price `bestAsk` adds them with `currency`. Price points add `validUntil`, `isLoneAsk` and `isUnbackedLoneAsk`. Best prices and NBBO depth quotes add `originalPriceCents` and `originalCurrency`, and NBBO and current price best prices add `validUntil`. NBBO adds `store`, the Rust Item Store price beside the market. `prices.latestAll()` adds `buyerTerms` and `buyerCostModelVersion`, and the current price response adds `buyerCostModelVersion`. `KNOWN_MARKETS` adds `49skins` and `steam-itemstore`. `BestPrice` is now an alias of `LatestBestPrice` with the same shape. New exported types: `PayWith`, `BuyerCostStatus`, `BestAskPrice`, `LatestPriceBuyerTerms`, `NbboStore` and `NbboStoreReason`.
