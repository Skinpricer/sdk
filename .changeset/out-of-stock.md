---
"@skinpricer/sdk": minor
---

Add `prices.outOfStock({ game, limit, offset })` for `GET /v2/prices/out-of-stock` (every paid plan), which lists the items with no live ask on any market, with their live `bestBid` and `buyOrders` and `lastKnown`, the last ask and last sale on record. `CurrentPriceResponse` adds the optional `lastKnown`, present only when none of the included markets has a live ask: such an item now returns 200 with empty `markets` instead of 404. `lastAsk` carries its `market`, `price`, `observedAt` and `resolution` (`10m` or `1d`); `lastSale` carries the median `price` over `window` (`24h`, `7d`, `30d` or `90d`), `saleCount`, `saleCount90d` and `snapshotAt`. Either is null when there is none. New exported types: `OutOfStockParams`, `OutOfStockResponse`, `OutOfStockItem`, `LastKnown`, `LastAsk` and `LastSale`.
