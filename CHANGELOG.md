# @skinpricer/sdk

## Unreleased

- Add `prices.outOfStock({ game, limit, offset })` for `GET /v2/prices/out-of-stock` (every paid plan), which lists the items with no live ask on any market, with their live `bestBid` and `buyOrders` and `lastKnown`, the last ask and last sale on record. `CurrentPriceResponse` adds the optional `lastKnown`, present only when none of the included markets has a live ask: such an item now returns 200 with empty `markets` instead of 404. `lastAsk` carries its `market`, `price`, `observedAt` and `resolution` (`10m` or `1d`); `lastSale` carries the median `price` over `window` (`24h`, `7d`, `30d` or `90d`), `saleCount`, `saleCount90d` and `snapshotAt`. Either is null when there is none. New exported types: `OutOfStockParams`, `OutOfStockResponse`, `OutOfStockItem`, `LastKnown`, `LastAsk` and `LastSale`.
- Add `screener.list()` for `GET /v2/screener` (Pro and Enterprise) and `screener.listEach()`, which follows `nextCursor`. They screen every CS2 item with a cash ask, from a table rebuilt hourly, by inclusive `min*`/`max*` bounds on the best ask, sale medians and counts, sell speed, listing change, days of supply, volatility, drawdown and rent share, and by `moveClass`, `moveWindow` (1 or 7), `itemType`, `weaponName`, `rarity`, `exterior` and `isStatTrak`, ranked by `sort` and `order`. Each row's `sales`, `sellSpeed`, `move1d`, `move7d`, `supply`, `risk` and `rent` are null when unknown, and `missing` gives the reason. The response also reports `rows`, `inputs`, `matched` and `excluded`, the rows each bound left out for a null value. New exported types: `ScreenerParams`, `ScreenerRangeFilters`, `ScreenerResponse`, `ScreenerRow`, `ScreenerBestAsk`, `ScreenerSales`, `ScreenerSellSpeed`, `ScreenerMove`, `ScreenerSupply`, `ScreenerRisk`, `ScreenerRent`, `ScreenerMissing`, `ScreenerInput`, `ScreenerExcluded`, `ScreenerFactor`, `ScreenerMoveClass`, `ScreenerSort`, `ScreenerItemType` and `ScreenerExterior`.
- Add `catalog.get(id, { lang, paintSeed })` and `catalog.getBySlug(slug, { lang, paintSeed })` for the keyless `GET /v1/catalog/items/:id` and `/v1/catalog/items/by-slug/:slug`. A `paintSeed` from 0 to 1000 returns that seed's CS2 pattern measurements on Case Hardened finishes and Marble Fade knives. `PricingListing`, and so `PricingTierListing`, adds the same fields: `patternClass`, `bluePct`, `goldPct`, `purplePct`, `backsideBluePct`, `backsideGoldPct`, `backsidePurplePct`, `redTipPct`, `blueTipPct`, `yellowTipPct`, `patternMethodVersion` and `patternGameBuild`, each optional and nullable, so older responses still type-check. Add `sales.coverage()` for `GET /v2/sales/coverage` (Pro and Enterprise), whose market rows may carry `patternClasses`, sale counts by pattern class with `null` for sales without a usable seed. New exported types: `CatalogItemParams`, `CatalogItemResponse`, `CatalogItem`, `CatalogItemPricing`, `CatalogCollection`, `CatalogCase`, `PatternClass`, `PatternMeasurements`, `SalesCoverageParams`, `SalesCoverageResponse`, `SalesMarketCoverage`, `SalesLaneCoverage`, `SalesMergedSales`, `SalesObserved`, `SalesInterval` and `SalesPatternCount`.
- `ValuedCopy` adds `bestMatchingBid`, the highest fresh cash bid the exact copy can fill, with `netCents` after fees and the `conditions` it requires (`phase`, `paintSeed`, `floatMin` and `floatMax`, all `null` for a bid open to any copy), and `bestMatchingBidReason` (`no_fresh_bid` or `unavailable`) when there is none. Both fields are optional, so responses without them still type-check. `AttributeType` adds `phase` and `seed`: `attributePrices.latest()` and `history()` with `markets: ["dmarket"]` and `attributes: ["phase", "seed", "float"]` return DMarket bids, and their history, that require a Doppler phase, paint seed or float range. New exported types: `BestMatchingBid`, `BestMatchingBidReason` and `MatchingBidConditions`.
- Add `sales.crafts()` for `GET /v2/sales/crafts` (Pro and Enterprise) and `sales.craftsEach()`, which follows `nextCursor`. They search archived CS2 sales on CSFloat and DMarket by `sticker` (a kit id or part of a name), `craftTag` or both, across items, filtered by `slots`, `weapon`, `marketHashName`, `markets` and a `from`/`to` range. Each sale carries its float, seed, stickers, each sticker's value at the sale date and `stickerValueShare`, the share of that value paid over a plain copy. `summary` covers every matching sale, overall and per craft tag. New exported types: `CraftSalesParams`, `CraftSalesFilters`, `CraftSalesByStickerParams`, `CraftSalesByCraftTagParams`, `CraftSalesResponse`, `CraftSale`, `CraftSaleSticker`, `CraftSaleStickerValue`, `CraftSalePlainCopy`, `CraftSaleVenue`, `CraftSummary` and `CraftRange`.
- Add `prices.daily({ game, date, ifNoneMatch })` for `GET /v2/prices/daily` and `prices.dailyDays({ game, from, to, ifNoneMatch })` for `GET /v2/prices/daily/days` (Pro and Enterprise). `daily()` downloads one closed UTC day's closing quotes file, decompresses the gzip NDJSON and returns `{ etag, version, final, rows }`: each `PricesDailyRow` is one item on one market with the day's lowest and closing ask, listing count, and highest and closing bid in USD cents, null when unknown. `dailyDays()` lists the days with a file, oldest first, with each file's `version`, `final`, `rows`, `bytes`, `generatedAt` and per-market coverage. A version changes only when the file's content does, so a copy stays current by downloading the days whose version differs from the one held. With a matching `ifNoneMatch` both return `null` for HTTP 304. New exported types: `PricesDailyParams`, `PricesDailyRow`, `PricesDailyFile`, `PricesDailyDaysParams`, `PricesDailyDaysResponse`, `PricesDailyDay` and `PricesDailyMarket`.
- Add `client.inventory.valueCopies()` for `POST /v2/inventory/copies`, which prices up to 200 exact CS2 copies by float, paint seed and Doppler phase. Each result is either the priced copy or that entry's error. A copy's `seedPremium` names the sales its fit read in `source`: `dmarket_sell_listing` or `dmarket_csfloat_sell_listing`. New exported types include `CopyInput`, `CopyValuationResponse`, `CopyValuationResult`, `ValuedCopy`, `CopyValuationError`, `SeedInventoryPremium` and `SeedPremiumSource`.
- A 403 raises `FeatureNotAvailableError` only when its code is `FEATURE_NOT_AVAILABLE`. Older plan gate responses with code `FORBIDDEN` now raise `PermissionError`.

## 0.7.0

### Minor Changes

- 631416a: Add `client.floatPremium.get()` and `client.floatPremium.bands()` for CS2 float premium estimates and per-market band tables on Pro and Enterprise.

### Patch Changes

- c805a31: `liquidity.bulk()` types the Doppler and Gamma Doppler entries in `variants` as `LiquidityBulkVariant`, keyed by display name. Each variant's `name` is its full key in `items`.
- cae0dc4: `PriceHistoryPoint` adds the optional, nullable `openPrice`, `openTime`, `closePrice` and `closeTime` fields that `history.byMarket()` returns for asks and bids.

## 0.6.1

### Patch Changes

- b7c7c62: `formatUsd(amount, { currency })` divides a converted amount by its currency's minor unit, the same `minorUnitDigits` the API reports in `fx`. It used to divide by 100 for every currency, so `formatUsd(1500, { currency: "JPY" })` printed `¥15` instead of `¥1,500`, and KWD amounts came out 10 times too large. USD and other 2-digit currencies format as before. `centsToUsd` stays USD only.
- 2c04fb7: `LatestPricesMirror.stream()` retries a snapshot that fails to load after a reset, with the same backoff and 10-attempt limit as opening the stream, and waits for `Retry-After` when the error carries one. It used to reject on the first failure. A 4xx other than 408 and 429 still rejects at once. `apply()` checks every change of a link before changing the copy, so a link that names an item the copy does not hold throws and leaves the copy as it was.
- ae0278f: `prices.rolling()` and `sales.daily()` decode the file one gzip member at a time and parse each line as it is decompressed, instead of holding the decompressed body, its text and every line at once. Peak memory while reading a file drops to about the size of the returned rows. Rows, errors and return types are unchanged. An abort is now noticed between members and while a member decodes, not only at the end.
- 7a03bdd: Deprecated: a 403 with code `FORBIDDEN` whose message says the plan "does not include access to this feature" is still a `FeatureNotAvailableError`, through 0.7.x. 0.8.0 removes this message match. The API now sends `FEATURE_NOT_AVAILABLE` for every plan gate, including the Pro or Enterprise gate on sales history, and that code alone will decide the class. Code that checks `instanceof FeatureNotAvailableError` or `code === "FEATURE_NOT_AVAILABLE"` needs no change.
- d5ae2a0: Quote types add the fields the API already sends. Current price asks add `payWith`, `buyerCostCents` and `buyerCostStatus`, and the current price `bestAsk` adds them with `currency`. Price points add `validUntil`, `isLoneAsk` and `isUnbackedLoneAsk`. Best prices and NBBO depth quotes add `originalPriceCents` and `originalCurrency`, and NBBO and current price best prices add `validUntil`. NBBO adds `store`, the Rust Item Store price beside the market. `prices.latestAll()` adds `buyerTerms` and `buyerCostModelVersion`, and the current price response adds `buyerCostModelVersion`. `KNOWN_MARKETS` adds `49skins` and `steam-itemstore`. `BestPrice` is now an alias of `LatestBestPrice` with the same shape. New exported types: `PayWith`, `BuyerCostStatus`, `BestAskPrice`, `LatestPriceBuyerTerms`, `NbboStore` and `NbboStoreReason`.
- 7bad9cd: Response types add the fields the API already sends. `PricingListing` adds `originalPriceCents`, `originalCurrency`, `listingUrl`, `charms`, `stickerValue` and `isStale`; `PricingListingsResponse` adds `tierListings`, and the float summary's `observedSource` adds `isStale`. `LiquidityResponse` adds `medianTimeToSellMinutes`, `p90TimeToSellMinutes` and the optional `salesEvidence`, and each `LiquidityMarketMetric` adds `referenceAskUsdCents`, `originalPriceCents`, `originalCurrency` and the two minute fields. Attribute price buckets add `isStale`, attribute history points add `avgAskBasis`, and `SchemaItem` adds the optional `imageSizes` and `paintIndexes`. `prices.stream()` messages now have a type: `LatestPricesStreamMessage`, a union of `LatestPricesHello`, `LatestPricesLink` and `LatestPricesReset` to narrow on `type`. Fields the API always sends are required, so only typed fixtures need them.

  `PricingListing.stickers` changes from `unknown[]` to `ListingSticker[]` (`name`, `slot` and an optional `wear`), the shape the API has always sent. This corrects the type rather than changing the API, but code that put other values in the array no longer compiles. New exported types: `ListingSticker`, `ListingCharm`, `ListingStickerValue`, `ListingStickerSlotValue`, `ListingStickerCraftTag`, `PricingTierListing`, `LiquiditySalesEvidence`, `LiquidityMarketSalesEvidence`, `LiquiditySalesEvidenceStatus`, `LiquiditySalesEvidenceLimitation`, `AttributeAvgAskBasis`, `LatestPricesHello`, `LatestPricesReset` and `LatestPricesStreamMessage`.

- 3d44e42: A 429 or 503 whose `Retry-After` exceeds `retry.maxDelayMs` is no longer retried early: the request fails at once instead of after up to `maxRetries` attempts that would be refused again. A `Retry-After` within `maxDelayMs` is still waited for, and backoff without `Retry-After` is unchanged. With `autoThrottle: true`, a retry also waits for the rate-limit window a 429 reported. Error `name` values such as `"RateLimitError"` survive minification. A 403 is a `FeatureNotAvailableError` only when its `code` is `FEATURE_NOT_AVAILABLE` or it is the API's plan feature gate; other 403s whose message mentions a plan or feature are a `PermissionError`.
- e8c8a8b: `formatUsd` shows IDR, COP and HUF amounts without decimals on every Node.js version, for example `formatUsd(150000, { currency: "IDR" })` → `IDR 1,500`. Node.js 18 and 20 ship an older ICU that showed them with 2 decimals (`IDR 1,500.00`). The amount is still divided by 100, the minor unit the API reports for these currencies.

## 0.6.0

### Breaking changes

- The snake_case response fields are gone from the aggregations, market analytics, recommendations, freshness and latency status, and bulk liquidity map types, because the API no longer sends them. Read the camelCase names instead, for example `marketHashName` for `market_hash_name`.
- `isSourceStale` is gone from `MarketPricePoint` and `LatestPriceBidPoint`, because the API never sent it. Use `sourceAgeSeconds` to judge how old a source's data is.
- `priceKind` is required on `PriceHistoryResponse` and `PriceHistoryByMarketResponse`, and `MarketSeries` adds the required `fxBasis`: `native` when the market quotes USD, `historical` when each value was converted to USD at the rate when it was observed. The API always sends both, so only typed fixtures need them.

### Minor Changes

- 98fbdb1: `LiquidityResponse`, from `liquidity.get()` and each `liquidity.batch()` result, adds the optional `buyOrderEstimates`: for CS2, how likely a buy order one cent above each market's best bid is to fill within 1 and 24 hours, from sale history alone. DMarket gives an `estimate`; Steam Community Market gives an `upper_bound`. Each entry is a union on `available`: an available estimate carries `fillProbability`, `evidence`, `confidence` and its cohort's `calibration`, and an unavailable one carries `reason`. The field is absent when the API has no estimates to serve, and always absent for Rust. New exported types: `BuyOrderEstimate`, `AvailableBuyOrderEstimate`, `UnavailableBuyOrderEstimate`, `BuyOrderEstimateMarket`, `BuyOrderEstimateKind`, `BuyOrderEstimateUnavailableReason`, `BuyOrderCohort`, `BuyOrderCalibration`, `BuyOrderEvidence` and `BuyOrderFillProbability`.
- 778bc4d: Game-scoped `pricing.get()` and `nbbo.get()`, and `prices.latestAll()`, take an optional `currency` (ISO 4217). Absent or `USD`, the response is unchanged. Another currency converts every price from USD at one rate, as an integer in that currency's minor unit, and the response states the rate in `fx`. `LatestPricesResponse.currency` widens from `"USD"` to `Currency`, and the snapshot's `ETag` differs per currency, so keep one `ifNoneMatch` value per currency. The v1 routes of the default client do not convert, so its `pricing.get()` and `nbbo.get()` params do not accept `currency`. New exported types: `PriceFx`, `GameCurrentPriceParams` and `GameNbboParams`. `HistoryFx` extends `PriceFx`.
- 63693a7: Add `history.batch()` to game-scoped clients for `POST /v2/pricing/history/batch`. It reads the aggregate history of up to 100 items (market hash names, slugs or canonical item ids) in one request and takes the single read's `from`, `to`, `interval`, `listingType`, `salesWindow`, `basis` and `currency`. The response keys `items` and `errors` by the entry as sent; an entry that matches no item (404) or several (409) is listed in `errors` and the others are still served. With a `currency` other than USD, `fx` gives the one rate used. The batch shares the 10,000-point budget of a single read (twice the buckets for `SALE_HISTORY`), takes at most 25 items in 10m buckets, and costs 5 rate-limit units per distinct item.
- efa63e9: `PriceHistoryPoint` adds the fields the API sends: `netBestBidCents` and `netSpreadBps`, `contributingMarkets` and `observations` on combined `SALE_HISTORY`, and `originalPriceCents` and `originalCurrency` on per-market `SELL_OFFER`. New exported type: `SaleHistoryObservation`.

  `priceKind` is now required on `PriceHistoryResponse` and `PriceHistoryByMarketResponse`, and `MarketSeries` adds the required `fxBasis`: `native` when the market quotes USD, `historical` when each value was converted to USD at the rate when it was observed, so the series also moves with FX. The API always sends both; typed fixtures need them.

- 54e57bb: Add the change feed of `GET /v2/prices/latest`. `prices.changes({ game, since })` reads `GET /v2/prices/latest/changes`, `prices.stream()` opens the WebSocket at `/v2/prices/stream`, and `prices.mirror({ game })` returns a `LatestPricesMirror`: a local copy of the snapshot that `sync()` brings up to date over HTTP and `stream()` keeps current over the WebSocket. The mirror resumes from the last applied link after a disconnect, loads a new snapshot after a reset, skips links it already applied, and takes the `markets`, `items`, `sides` and `best` filters. The client config takes `webSocket` for runtimes without a global `WebSocket`, such as Node.js before 22.
- 643e2bb: `prices.latestAll()` takes `include: "priceLevels"`, which adds the optional `priceSince`, `previousPrice` and `previousPriceSince` to every `markets[]` and `buyOrders[]` quote of the all-item snapshot. `LatestPriceAskPoint` and `LatestPriceBidPoint` extend `PriceLevel`. Each field is absent when unknown, and always absent without `include`. The body with price levels has its own `ETag`, so keep one `ifNoneMatch` value per currency and `include`. The snapshot's `bestAsk` and `bestBid` do not carry these fields.
- 5b7d50a: Current price `markets[]`, `buyOrders[]`, `bestAsk` and `bestBid`, and NBBO `bestAsk` and `bestBid`, add the optional `priceSince`, `previousPrice` and `previousPriceSince`: when the current price was first observed on that market and side, and the price level before it. Current price `markets[]` are typed as `MarketAskPricePoint`, which adds the optional `secondBestPrice` and `listingsWithin2Percent` the API sends for CS2 `swapgg` and `itrade` asks. Each field is absent when unknown. The all-item snapshot's `bestAsk` and `bestBid` are typed as `LatestBestPrice`, which does not have these fields. New exported types: `PriceLevel`, `MarketAskPricePoint` and `LatestBestPrice`.
- 3fa126a: Add `prices.rolling({ game, ifNoneMatch })` for `GET /v2/prices/rolling` (Pro and Enterprise). It downloads one game's rolling statistics file, decompresses the gzip NDJSON and returns `{ etag, windowEnd, receivedThrough, rows }`. Each `PricesRollingRow` is an ask, sales or points row for one item and market, with `windows` keyed `7d` to `90d` (asks) or `7d` to `365d` (sales). Every window has `count`, the native `median` as decimal text, `usdCentsMedian` and `completeness`; a null median is unknown, never `0`. With a matching `ifNoneMatch` the method returns `null` for HTTP 304. Before the first build the API answers 503, which arrives as a `ServerError` with `Retry-After`.
- 8e06cfe: Remove `isSourceStale` from `MarketPricePoint` and `LatestPriceBidPoint`. The API never sent it, so a read type-checked but always returned `undefined`. Use `sourceAgeSeconds` to judge how old a source's data is.
- 2423995: Remove the snake_case response fields from the aggregations, market analytics, recommendations, freshness and latency status, and bulk liquidity map types, including `BestPrice.updated_at` and `is_stale`. The API no longer sends them, so a read such as `item.market_hash_name` type-checked but returned `undefined`. Read the camelCase names instead (`marketHashName`, `updatedAt`, `isStale`). Typed fixtures for these responses no longer need the snake_case fields.
- 8c5a8a8: Add `sales.daily({ game, date, ifNoneMatch })` for `GET /v2/sales/daily` (Pro and Enterprise). It downloads one closed UTC day's sales file, decompresses the gzip NDJSON and returns `{ etag, final, receivedThrough, rows }`, where each row is a `SalesDailyRow`. Counts, medians, means and USD amounts are `null` when unknown, never `0`. With a matching `ifNoneMatch` the method returns `null` for HTTP 304. A non-final file is replaced once by a final build that adds late sales, so keep the ETag and ask again.
- e41b6f1: `history.get()` takes `basis` for combined `SALE_HISTORY`. On game-scoped clients, `history.get()` and `history.byMarket()` also take `currency`, which converts every price at the one rate given in `fx`. The v1 history routes reject `currency`, so the default client's params do not accept it. `PriceHistoryResponse` adds the fields the API sends: `basis`, `statistic`, `volumeBasis` and `steamWallet` on combined `SALE_HISTORY`, `corrections` when stored history known to be wrong was left out, and `fx`. `PriceHistoryByMarketResponse` adds `corrections` and `fx`. Batch items share `PriceHistoryResponse`, so they carry the same fields. New exported types: `GamePriceHistoryParams`, `HistoryCorrection` and `SteamWalletHistory`.

## 0.5.0

### Breaking changes

- `ExecutionAdjustedBestPrice.appliedFeeBps` and `withdrawalFlatUsdCents` can be `null`.
- Typed fixtures for aggregations, market analytics, recommendations, freshness and latency status, and the bulk liquidity map need the new camelCase fields.
- Earlier SDK versions stop working for NBBO lookups by name on 2027-01-15, when the API rejects `market_hash_name`. Upgrade before then.

### Minor Changes

- 8364e62: - Add the camelCase name beside every snake_case response field on aggregations, market analytics, recommendations, freshness and latency status, and the bulk liquidity map, for example `marketHashName` beside `market_hash_name` and `updatedAt` beside `updated_at`. The snake_case fields are marked `@deprecated`. The API stops sending them on 2027-01-15, so switch reads to the camelCase names before then. Typed fixtures for these responses need the camelCase fields.
  - `nbbo.get()` and `nbbo.depth()` send `marketHashName` instead of the deprecated `market_hash_name` query parameter, which the API rejects with a 400 error from 2027-01-15. Earlier SDK versions stop working for NBBO lookups by name on that date.
  - `ValidationError.messages` lists the rejected fields and parameters from the error body's `details`, and the error message includes them. Errors take `requestId` from the response body when the `X-Request-Id` header is missing.
  - Add the price-meaning fields: `priceKind` and `purchasable` on quotes and best prices, `valueKind` on bids, `sellBasis` on market analytics and sell-offer history series, `priceKind` on history responses and aggregates, `suggestedPriceKind` on recommendations, and `feeStatus` and `feeModelVersion` on execution-adjusted NBBO quotes. New exported types: `QuotePriceKind`, `ValueKind`, `SellBasis`, `FeeStatus` and `HistoryPriceKind`.
  - `ExecutionAdjustedBestPrice.appliedFeeBps` and `withdrawalFlatUsdCents` can be `null` when the fees are unknown. Handle null before calculating with them.
- 038b323: Add `bestMarketToListPayout` to `LiquidityResponse`, `LiquiditySummaryResponse` and `LiquidityBulkItem`, plus the `LiquidityPayout` type. It says what `bestMarketToList` pays the seller: `cash`, `wallet`, `bot_rate` or `unknown`, and is null exactly when `bestMarketToList` is null. `wallet` means Steam Community Market, which pays Steam Wallet funds that cannot be withdrawn. Check it before treating the best market as a cash exit.

### Patch Changes

- 9253aff: Document the `candidateLimit` range of `arbitrage.opportunities()` as 50–1000. The API rejects values above 1000 with a 400 error.

## 0.4.0

### Breaking changes

- `liquidity.bulk()` and `liquidity.manifest()` take request options as their second argument: `bulk({ signal })` becomes `bulk(undefined, { signal })`.
- `MarketPricePoint.quoteSize` and `totalQuantity` can be `null`.
- `MarketHealthRow.healthBars` and `freshnessCoveragePct` are required, and history types require `effectiveInterval`.
- The CS2 liquidity market list replaces `csdeals` with `steamcommunity`.
- The CS2 client's `liquidity.get("items")` rejects with a `ConfigurationError`; use `liquidity.bulk()` for the whole-catalog map.

### Minor Changes

- edb9ed7: - `MarketPricePoint.quoteSize` and `totalQuantity` can be `null` when a source publishes a best bid without its size. Null means unknown, not zero. Handle it before calculating a trade size.
  - Add `sourceUpdatedAt`, `sourceTimeKind`, `sourceAgeSeconds` and `isSourceStale` to `MarketPricePoint`, plus the `SourceTimeKind` type. They describe when the source produced its data and are absent when that is unknown. `fetchedAt` is when a price was last read or confirmed still current, not the age of the data.
  - `MarketHealthRow.healthBars` and `freshnessCoveragePct` are now required, as every response includes them. Both games return 48 half-hour bars covering the trailing 24 hours. CS2 rows can include `catalogCompleteness`.
  - `liquidity.bulk()` and `liquidity.manifest()` accept `{ ifNoneMatch }` and return `null` when the snapshot is unchanged (HTTP 304), like `schema.snapshot()`. Request options are now their second argument: replace `bulk({ signal })` with `bulk(undefined, { signal })`.
  - Add `client.prices.latestAll({ game })` for `GET /v2/prices/latest`, the Enterprise snapshot of every item of one game with each market's ask and bid. It accepts `ifNoneMatch` and returns `null` when the snapshot is unchanged. New exports: `PricesResource`, `LatestPricesParams`, `LatestPricesResponse`, `LatestPriceItem`, `LatestPricePoint`, `LatestPriceAskPoint` and `LatestPriceBidPoint`.
  - Add `originalPriceCents`, `originalCurrency`, `totalOrdersCount`, `orderBookComplete` and `outlier` to `MarketPricePoint`, and `basis` to `AggregatePriceData`. `KNOWN_MARKETS` adds `rapidskins` and `youpin`.
- 109fced: Add game-scoped CS2 and Rust clients, item schema snapshots and deltas, and updated history, liquidity, and market-health types. Preserve the existing CS2 API methods. Keep public market-health requests keyless and enforce request timeouts while reading response bodies.

  History types now require effectiveInterval. Market health counts and bars can be null, and the CS2 liquidity market list replaces csdeals with steamcommunity. Consumers with strict fixtures or exhaustive switches should update them to match these response contracts.

  Arbitrage types now include each quote's priceLevelQuantity, seller-net spread, and fee metadata. Capacity and estimated notional can be null when capacity at the displayed prices is unverified. Handle nullable fields before calculations and update typed fixtures to include the added response fields. The minimum notional still defaults to 1000 cents; positive values require verified capacity, while an explicit zero also includes indicative price pairs.

### Patch Changes

- 0f3eff4: Reject empty, `.` and `..` path segments with a `ConfigurationError` before any request is sent. URL parsing resolves those segments, so a call such as `schema.get("..")` previously reached a different endpoint.

  The CS2 client's `liquidity.get("items")` now rejects with a `ConfigurationError` instead of requesting the whole-catalog map. Use `liquidity.bulk()` for that map.

## 0.3.0

### Minor Changes

- e114c14: Add liquidity and market-health resources, market-hash-name aggregation lookups, and sync the integrated-market list.

  - New `liquidity` resource: `client.liquidity.get()`, `.summary()`, `.batch()`, `.bulk()`, and `.manifest()` for cross-market liquidity and expected time-to-sell. Exports `LiquidityResponse`, `LiquiditySummaryResponse`, `LiquidityBatchResponse`, `LiquidityBulkResponse`, `LiquidityBulkManifest`, `LiquidityBulkItem`, `LiquidityMarketMetric`, `LiquidityParams`, `LiquidityBatchBody`, plus the `LIQUIDITY_BADGES`, `LIQUIDITY_CONFIDENCE`, `LIQUIDITY_LABELS`, and `SUPPORTED_LIQUIDITY_MARKETS` constants.
  - New `markets` resource: `client.markets.health()` returns per-market integration status as `MarketHealthRow[]`. It targets the public API host via the new `publicBaseUrl` config (derived from `baseUrl` by default), exported as `DEFAULT_PUBLIC_BASE_URL`.
  - `aggregations.minPrices()` and `aggregations.maxOrders()` now accept `marketHashNames` as an alternative to `ids`.
  - `KNOWN_MARKETS` now lists all 18 integrated markets (adds `avanmarket` and `csdeals`).

## 0.2.0

### Minor Changes

- 37a3bb0: Add `executionAdjusted` to the NBBO response (`client.nbbo.get()`): fee- and executability-adjusted best bid/ask (`price`, `rawPrice`, `appliedFeeBps`, `withdrawalFlatUsdCents`, `executability`, `reasons`) plus `spreadBps`, `locked`, `crossed`, `executableConfidence`, `reasons`, and `feeModelVersion`. Adds exported types `ExecutionAdjustedNbbo` and `ExecutionAdjustedBestPrice`.

## 0.1.0

Initial release.

- `SkinpricerClient` with typed resource namespaces for all 19 API-key-protected pricing endpoints:
  `pricing`, `history`, `nbbo`, `aggregations`, `items`, `status`, `arbitrage`, `recommendations`,
  `marketAnalytics`, `attributePrices`, `buff163`.
- Zero runtime dependencies — built on the platform `fetch`.
- Typed error hierarchy (`AuthenticationError`, `FeatureNotAvailableError`, `RateLimitError`,
  `ValidationError`, `NotFoundError`, `ServerError`, `NetworkError`, `TimeoutError`).
- Rate-limit metadata, request timeouts, `AbortSignal` cancellation, and GET-only retry with backoff.
- Opt-in money helpers (`centsToUsd`, `formatUsd`) and `parseIsoDate`.
