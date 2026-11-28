---
"@skinpricer/sdk": minor
---

Add `prices.rolling({ game, ifNoneMatch })` for `GET /v2/prices/rolling` (Pro and Enterprise). It downloads one game's rolling statistics file, decompresses the gzip NDJSON and returns `{ etag, windowEnd, receivedThrough, rows }`. Each `PricesRollingRow` is an ask, sales or points row for one item and market, with `windows` keyed `7d` to `90d` (asks) or `7d` to `365d` (sales). Every window has `count`, the native `median` as decimal text, `usdCentsMedian` and `completeness`; a null median is unknown, never `0`. With a matching `ifNoneMatch` the method returns `null` for HTTP 304. Before the first build the API answers 503, which arrives as a `ServerError` with `Retry-After`.
