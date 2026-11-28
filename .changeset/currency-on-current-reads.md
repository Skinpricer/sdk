---
"@skinpricer/sdk": minor
---

Game-scoped `pricing.get()` and `nbbo.get()`, and `prices.latestAll()`, take an optional `currency` (ISO 4217). Absent or `USD`, the response is unchanged. Another currency converts every price from USD at one rate, as an integer in that currency's minor unit, and the response states the rate in `fx`. `LatestPricesResponse.currency` widens from `"USD"` to `Currency`, and the snapshot's `ETag` differs per currency, so keep one `ifNoneMatch` value per currency. The v1 routes of the default client do not convert, so its `pricing.get()` and `nbbo.get()` params do not accept `currency`. New exported types: `PriceFx`, `GameCurrentPriceParams` and `GameNbboParams`. `HistoryFx` extends `PriceFx`.
