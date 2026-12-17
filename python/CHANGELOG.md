# skinpricer

## Unreleased

- `arbitrage.opportunities()` accepts `sort="riskAdjusted"` and `min_risk_adjusted_spread_bps=`. Opportunities type `holdDays`, `holdRiskBps`, `holdRiskBasis`, `holdRiskReason` and `riskAdjustedNetSpreadBps`, and the response types `holdRiskModel`.
- `screener.list()` and `screener.list_each()` accept `game="rust"`. Rust rows have sales, supply and risk; their other factors are null with the missing reason `not_for_game`.
- Add response types for CS2 seed premiums and underpriced patterns. Inventory valuations and copy checks can include `seedPremium.patternClass` when the estimate pools sales by class.
- Add `sales.changes()` for one page of live sales and `sales.poll()` to follow the cursor until caught up. On Pro and Enterprise, `sales.stream()` follows the WebSocket, resumes after a disconnect and starts with new sales after a reset.
- Add `prices.out_of_stock(game=, limit=, offset=)` for `GET /v2/prices/out-of-stock`, which lists the items with no live ask on any market, with their live bids and `lastKnown`, the last ask and last sale on record. `CurrentPriceResponse` types the optional `lastKnown` the API sends when no market has a live ask.
- Add `screener.list(game=, min_*=, max_*=, move_class=, move_window=, item_type=, weapon_name=, rarity=, exterior=, is_stat_trak=, sort=, order=, limit=, cursor=)` for `GET /v2/screener`, which screens every CS2 item with a cash ask by its sales, sell speed, price moves, supply, risk and rent, and `screener.list_each()`, which follows `nextCursor`.
- Add `catalog.get(id, lang=, paint_seed=)` and `catalog.get_by_slug(slug, lang=, paint_seed=)` for the keyless CS2 catalog item reads; a `paint_seed` from 0 to 1000 returns that seed's pattern measurements. Listing rows, tier listings included, type the same optional pattern fields. Add `sales.coverage(game=, id=, slug=, market_hash_name=, markets=, from_=, to=, received_through=)` for `GET /v2/sales/coverage`, whose market rows may carry `patternClasses`.
- Add `sales.crafts(sticker=, craft_tag=, slots=, weapon=, market_hash_name=, markets=, from_=, to=, limit=, cursor=)` for `GET /v2/sales/crafts`, which searches archived CS2 sales on CSFloat and DMarket by sticker or craft tag across items, and `sales.crafts_each()`, which follows `nextCursor`.
- Add `prices.daily(game=, date=, if_none_match=)` for `GET /v2/prices/daily`, which returns one closed UTC day's closing quotes file as `{etag, version, final, rows}`, and `prices.daily_days(game=, from_=, to=, if_none_match=)` for `GET /v2/prices/daily/days`, which lists the days with a file and each file's `version`.
- First release: sync and async clients for every route of `@skinpricer/sdk`, typed responses, conditional reads, the price change feed mirror, and retries that honour `Retry-After`.
- A 403 raises `FeatureNotAvailableError` only when its code is `FEATURE_NOT_AVAILABLE`. Older plan gate responses with code `FORBIDDEN` raise `PermissionDeniedError`.
