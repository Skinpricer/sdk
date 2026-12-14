---
"@skinpricer/sdk": minor
---

Add `sales.crafts()` for `GET /v2/sales/crafts` (Pro and Enterprise) and `sales.craftsEach()`, which follows `nextCursor`. They search archived CS2 sales on CSFloat and DMarket by `sticker` (a kit id or part of a name), `craftTag` or both, across items, filtered by `slots`, `weapon`, `marketHashName`, `markets` and a `from`/`to` range. Each sale carries its float, seed, stickers, each sticker's value at the sale date and `stickerValueShare`, the share of that value paid over a plain copy. `summary` covers every matching sale, overall and per craft tag. New exported types: `CraftSalesParams`, `CraftSalesFilters`, `CraftSalesByStickerParams`, `CraftSalesByCraftTagParams`, `CraftSalesResponse`, `CraftSale`, `CraftSaleSticker`, `CraftSaleStickerValue`, `CraftSalePlainCopy`, `CraftSaleVenue`, `CraftSummary` and `CraftRange`.
