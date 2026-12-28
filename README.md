# @skinpricer/sdk

Official, fully-typed TypeScript SDK for the [Skinpricer](https://skinpricer.com) pricing API —
current and historical CS2 and Rust market pricing, NBBO, order-book depth,
liquidity, and item schemas. CS2 also supports arbitrage, recommendations, and attribute pricing.

- **Fully typed** — every request param and response is typed; responses mirror the API exactly.
- **Zero runtime dependencies** — built on the platform `fetch`.
- **Typed errors** — `AuthenticationError`, `RateLimitError`, `FeatureNotAvailableError`, and more.
- **Batteries included** — request timeouts, `AbortSignal` cancellation, automatic retries with
  backoff, and rate-limit metadata.

## Install

```bash
npm install @skinpricer/sdk
# or: pnpm add @skinpricer/sdk / yarn add @skinpricer/sdk
```

Requires Node.js ≥ 18.17, or another server-side runtime with a global `fetch`,
such as Bun, Deno or an edge runtime. Do not put your API key in a browser, because
every visitor to the page can read it. Call the API from your server, or
point `baseUrl` at your own proxy that adds the key.

## Quick start

```ts
import { SkinpricerClient, centsToUsd } from "@skinpricer/sdk";

const client = new SkinpricerClient({
  apiKey: process.env.SKINPRICER_API_KEY!,
});

const price = await client.pricing.get("AK-47 | Redline (Field-Tested)", {
  markets: ["csfloat", "buff163"],
});

console.log(price.aggregate?.minPrice); // integer USD cents
console.log(centsToUsd(price.aggregate?.minPrice ?? 0)); // 15.5
```

> **Prices are integer USD cents.** Timestamps are ISO-8601 strings. Use the opt-in helpers
> `centsToUsd` / `formatUsd` and `parseIsoDate` when you want dollars or `Date`s.

## CS2 and Rust

Existing calls use the CS2 v1 API. Select a game for the v2 API:

```ts
const rust = client.forGame("rust");
const cs2 = client.forGame("cs2");

const price = await rust.pricing.get("Tempered AK47");
const history = await rust.history.byMarket("Tempered AK47", {
  interval: "HOUR_1",
  listingType: "SELL_OFFER",
});
const liquidity = await rust.liquidity.get("Tempered AK47", {
  market: "skinport",
});
```

Game-scoped clients share authentication, retries, and rate-limit throttling with
their parent. Every request includes the selected game. Creating a scoped client
does not change other clients or the default CS2 calls.

| Resource    | Game-scoped methods for CS2 and Rust        |
| ----------- | ------------------------------------------- |
| `pricing`   | `get`, `listings`                           |
| `history`   | `get`, `byMarket`, `batch`                  |
| `items`     | `search`, `searchEach`                      |
| `nbbo`      | `get`, `depth`                              |
| `liquidity` | `get`, `summary`, `batch`                   |
| `schema`    | `snapshot`, `get`, `changes`, `changesEach` |
| `markets`   | `health`                                    |

Aggregations, arbitrage, recommendations, market analytics, attribute prices,
BUFF163 attribute endpoints, freshness/latency status, and bulk item/liquidity
exports remain on the default CS2 client. They are absent from game-scoped clients.
Plan permissions apply to each endpoint. A game scope does not add features to a plan.

### Prices in another currency

Game-scoped `pricing.get`, `nbbo.get`, `history.get`, `history.byMarket` and
`history.batch`, and `prices.latestAll`, take an optional `currency` (ISO 4217,
such as `"EUR"`). Without it, or with `"USD"`, prices are USD cents and the response
has no `fx`. With another currency, every price is an integer in that currency's
minor unit, converted from USD at the one rate the response gives in `fx`:

```ts
const price = await cs2.pricing.get("AK-47 | Redline (Field-Tested)", {
  currency: "EUR",
});
price.fx; // { base: "USD", quote: "EUR", rate: 0.9127, minorUnitDigits: 2, ... }
```

`minorUnitDigits` is 2 for most currencies, 0 for JPY, KRW, VND and CLP, and 3 for
KWD. Fields named in USD, such as `withdrawalFlatUsdCents`, stay USD cents, and
`originalPriceCents` keeps the venue's own amount. The SDK does not convert prices
itself. The default client's v1 routes do not take `currency`. To display a
converted amount, pass its currency to `formatUsd(amount, { currency: price.fx.quote })`,
which divides by the currency's minor unit; `centsToUsd` is for USD cents only.

Pricing `buyOrders[]` entries can report `quoteSize: null` and `totalQuantity: null`
when a source publishes a best bid without its size. Null means the quantity is
unknown, while zero is a reported count. The price is still useful for comparison
but does not establish executable depth or a trade size.

A price point's `fetchedAt` is when the price was last read or confirmed still
current, so it can be recent while the source's data is older. Where a source
states when it produced its data, price points add `sourceUpdatedAt`,
`sourceTimeKind` (`payload`, `last_modified`, `cdn_age` or `none`),
and `sourceAgeSeconds` (the data's age when it was read). Use `sourceAgeSeconds`
to judge how old the source's data is. Most sources state no such time, so these
fields are usually absent. Treat an absent value as unknown, not as fresh.

Current price `markets[]`, `buyOrders[]`, `bestAsk` and `bestBid`, and NBBO
`bestAsk` and `bestBid`, can add `priceSince`, when the price was first observed
on that market and side, with `previousPrice` and `previousPriceSince` for the
level before it. `priceSince` is the start of the current price level, not the
listing time, and its resolution is the observation cadence. CS2 `swapgg` and
`itrade` asks also add `secondBestPrice` and `listingsWithin2Percent`, the next
listing and the listings priced at most 2% above the ask. Each field is absent
when unknown. `prices.latestAll` returns the first three on `markets[]` and
`buyOrders[]` only with `include: "priceLevels"`.

CS2 current price asks, in `markets[]` and `bestAsk`, add `payWith` and
`buyerCostCents`. `payWith` says what a buyer pays with: `cash`, `wallet`
(Steam Wallet funds), `site_credit` (venue credit that cannot be cashed out) or
`unknown`. A `site_credit` ask has no money price, so do not compare it with cash
asks; without a `markets` filter, `bestAsk` leaves those asks out.
`buyerCostCents` is the checkout price from site balance, excluding top-up and
payment fees, and is null when `buyerCostStatus` is `unavailable`. The all-item
snapshot states the same terms once per market in `buyerTerms`.

CS2 arbitrage `spreadBps` and `spreadCents` describe gross price differences.
`netSpreadBps` and `estimatedNetCents` account for estimated seller commission;
withdrawal and transfer costs are excluded. Both `minSpreadBps` and
`sort: "spreadBps"` use the spread after seller commission. Fee metadata is
available as `sellerFeeBps`, `feeModelVersion`, and optional `assumedFees`.

Each quote's `priceLevelQuantity` describes verified quantity at its displayed
price, or `null` when unknown. `quoteSize` is the market's reported aggregate
quantity. Arbitrage results can return `null` for `maxTradableQuantity` and
`estimatedNotionalCents` when capacity at the displayed prices is unverified.
Handle those values before calculations or display. `minNotionalCents` defaults
to `1000`; positive values require verified capacity. Set it to `0` to also
include indicative price pairs with unknown capacity.

Every CS2 buy market holds a purchase for 7 days (`holdDays`) before it can be
sent to the sell market. `holdRiskBps` is the item's 95% 7-day historical value
at risk, and `riskAdjustedNetSpreadBps` is `netSpreadBps` minus it, so it can be
negative. Both are `null` when the item has no risk data; `holdRiskReason` says
why. `holdRiskModel` on the response describes the measure. `sort:
"riskAdjusted"` ranks by `riskAdjustedNetSpreadBps` with `null` values last, and
`minRiskAdjustedSpreadBps` (-20000 to 20000) leaves out opportunities below it
or with a `null` value.

`history.batch` reads the aggregate history of up to 100 items in one request:

```ts
const batch = await cs2.history.batch({
  items: ["AK-47 | Redline (Field-Tested)", "awp-asiimov-field-tested"],
  from: "2026-10-29T00:00:00Z",
  to: "2026-11-28T00:00:00Z",
  interval: "DAY_1",
});
batch.items["awp-asiimov-field-tested"]?.history; // same body as history.get
batch.errors; // entries that matched no item (404) or several (409)
```

Each entry is a market hash name, a slug or a canonical item id, and the response
keys `items` and `errors` by the entry as sent. The batch shares the single read's
10,000-point budget: items x buckets, counting both ends, and twice that for
`SALE_HISTORY`. 100 items fit 30 days of `DAY_1`, or 4 days of `HOUR_1` for asks or
bids. A batch in
10m buckets takes at most 25 items. The API rejects a larger batch with a 400
error. Each distinct item costs 5 rate-limit units, as a single history read does.
With `currency`, every item is converted at the one rate given in `fx`.

History responses include `effectiveInterval`, the actual bucket width of the
returned data: `10m`, `1h`, or `1d`. It can differ from the requested interval.
Sell-offer history describes observed asks. Its maximum can include extreme
listings and is not a fair-value estimate. Sales-history volume describes the
selected rolling window; summing adjacent points would count overlapping sales.
Combined `SALE_HISTORY` covers cash venues only and says so in `basis`,
`statistic` and `volumeBasis`. Steam Community Market wallet sales, gross of Steam
fees, are in `steamWallet` instead. When a response leaves out stored history known
to be wrong, `corrections` lists each market and range it left out. Game-scoped
`history.get` and `history.byMarket` take `currency` and return the rate in `fx`.

For `SELL_OFFER` and `BUY_ORDER`, `history.byMarket` can return `openPrice`,
`openTime`, `closePrice` and `closeTime` on each point in `series[].history`.
The prices are the venue's lowest ask or highest bid in the first and last
10-minute buckets that reported one. The times are the UTC start of those
buckets. Prices are integer USD cents by default and integer minor units of the
requested currency when converted. On a 10-minute point the open and close both
use the point's own `timestamp` and `minPrice` for asks or `maxPrice` for bids.
The API omits all four fields on aggregate and `SALE_HISTORY` points.

When an open or close is unavailable, its price and time are both `null`. For
CS2 hourly and daily points, observations before 2026-11-28 leave the open pair
null. If all observations predate that cutoff, both pairs are null. For Rust
hourly and daily points, each pair depends on whether the corresponding first
or last observed hour has open or close data.

Liquidity may report `INSUFFICIENT_DATA`, with a null score and no numeric sale-time estimate.
This means there is not enough evidence for an estimate, not that no trades occur.
Rust market health can also return null counts or null history bars when the source
does not establish those values. Preserve those nulls instead of displaying zero.

CS2 liquidity results can include `buyOrderEstimates`, one entry per market, with the
chance that a buy order one cent above the best bid fills within 1 and 24 hours.
Check `available` first. Steam entries are upper bounds (`kind: "upper_bound"`),
because Steam fills the oldest eligible buy order first. The field is absent when no
estimates are being served.

## Item schemas

Use item lookups and deltas for small updates. A full snapshot contains the entire
catalog and can be large.

```ts
import { getMeta } from "@skinpricer/sdk";

const schema = client.forGame("rust").schema;
const { item } = await schema.get("Tempered AK47");
const snapshot = await schema.snapshot();
const etag = getMeta(snapshot)?.headers.get("etag");

if (etag) {
  const next = await schema.snapshot({ ifNoneMatch: etag });
  if (next !== null) {
    // Replace your cached snapshot with next.
  }
}

for await (const changed of schema.changesEach({
  since: snapshot.schemaVersion,
})) {
  // Apply changed to your local catalog.
}
```

`schema.snapshot({ ifNoneMatch })` returns `null` for HTTP 304. Delta cursors belong
to the selected game. Keep the original `since` value while paging, and save the
returned catalog version only after processing every page.

The CS2 client's `liquidity.bulk()` and `liquidity.manifest()` accept the same
`{ ifNoneMatch }` first argument and also return `null` for HTTP 304. Pass
request options to them as the second argument.

## All-item prices

Enterprise plans can read every item of one game in one call. The method is on the
default client and takes the game as a parameter.

```ts
const latest = await client.prices.latestAll({ game: "cs2" });
const etag = getMeta(latest)?.headers.get("etag");

if (etag) {
  const next = await client.prices.latestAll({
    game: "cs2",
    ifNoneMatch: etag,
  });
  if (next !== null) {
    // Replace your cached snapshot with next.
  }
}
```

Each item lists every market's ask in `markets` and bid in `buyOrders`, with
`bestAsk` and `bestBid`. Items without a servable quote are left out. The response
is large; runtimes with a built-in `fetch` request and decode gzip themselves, so
the SDK sets no `Accept-Encoding` header. While no current snapshot exists, the API
answers 503 with `Retry-After`, which is retried as described under
[Retries and timeouts](#retries-and-timeouts); the `ServerError` reports it as
`rateLimit.retryAfterSeconds`.
`latestAll({ game, currency })` serves the snapshot in another currency, with its
own `ETag` for each currency, so keep one `ifNoneMatch` value per currency.
`latestAll({ game, include: "priceLevels" })` adds `priceSince`, `previousPrice`
and `previousPriceSince` to every `markets[]` and `buyOrders[]` quote, but not to
`bestAsk` or `bestBid`. That body is up to twice as large gzipped and has its own
`ETag`, so keep one `ifNoneMatch` value per currency and `include`. The first such
request after a quiet period can take up to 30 seconds.

### Keeping a copy current

A mirror holds one game's snapshot and applies the change feed to it, so you
download the full snapshot once and then only what changed.

```ts
const mirror = client.prices.mirror({ game: "cs2" });

// Over HTTP: the first call loads a snapshot, later calls apply the new links.
await mirror.sync();
mirror.item("<canonicalItemId>")?.markets;

// Or pushed over a WebSocket until the signal aborts.
const controller = new AbortController();
await mirror.stream({
  signal: controller.signal,
  onLink: (link) => {
    // link.changes lists the fields replaced since the previous snapshot.
  },
  onSnapshot: (reason) => {
    // A new snapshot replaced the copy, after a reset when reason is set.
  },
});
```

After each link the copy equals the published snapshot on every field except
`fetchedAt`, `updatedAt`, `sourceUpdatedAt` and `sourceAgeSeconds`, which keep
their value as of the point's last change. The feed does not keep the order of
`markets` and `buyOrders`: a replaced point keeps its place and a new one is
appended. `toSnapshot()` returns the copy with items ordered by `canonicalItemId`.

The feed keeps 15 minutes of links. When the cursor is older, or the chain broke
after it, the feed answers with a reset and the mirror loads a new snapshot.
`stream()` reconnects from the last applied link after a disconnect, retries a
snapshot that fails to load (after `Retry-After` when the API sends one), and
rejects with a `PermissionError` when the key is no longer admitted.

Pass `markets`, `items` (canonicalItemIds, at most 1,000), `sides` (`ask`, `bid`)
or `best` to `mirror()` to follow part of the snapshot. The copy then holds only
what the filter selects, and `bestAsk` and `bestBid` are null when the filter does
not send their changes; `best` is off by default with `markets`. To widen a filter,
create a new mirror.

`prices.changes()` and `prices.stream()` are the endpoints underneath, for your
own transport: apply their links with `mirror.load(snapshot, etag)` and
`mirror.apply(link)`. The feed follows the default snapshot, read without
`currency` or `include`. `stream()` uses the global `WebSocket`, which Node.js 22 and
later provide. On older runtimes pass a factory, for example with the
[ws](https://github.com/websockets/ws) package:

```ts
import WebSocket from "ws";

const client = new SkinpricerClient({
  apiKey: "sk_live_...",
  webSocket: (url, headers) => new WebSocket(url, { headers }),
});
```

### Items with no live ask

`prices.outOfStock()` lists, on every paid plan, the items no market has a live ask
for, with their live bids and the last ask and last sale on record for each. Items with no bid, no past ask and no recent sale are left out.
The list is rebuilt about every 10 minutes; `builtAt` says when.

```ts
const page = await client.prices.outOfStock({ game: "cs2", limit: 1000 });

for (const item of page.items) {
  const { lastAsk, lastSale } = item.lastKnown;
  // lastAsk.observedAt and lastSale.snapshotAt date each one.
}
// page.total counts the whole list; pass `offset` for the next page.
```

`pricing.get()` returns the same `lastKnown` when none of the requested markets has
a live ask, so `markets` is empty. Neither `lastAsk` nor `lastSale` is a current price. Such an
item answers 200; only an item with no live ask, no bid, no past ask and no recent
sale answers 404.

## Live sales

Every plan can read CS2 and Rust sales in the order Skinpricer received them.
`sales.changes()` reads one page. `sales.poll()` yields pages until `complete` is
true, then stops. Save the page's `cursor` after processing its sales, even if
the page is empty. The cursor advances past sales your filters skipped.

```ts
import type { SalesStreamParams } from "@skinpricer/sdk";

const filter: SalesStreamParams = {
  game: "cs2",
  markets: ["skinport"],
  minPriceCents: 500,
};
let after: string | undefined;
for await (const page of client.sales.poll({ ...filter, after })) {
  for (const sale of page.sales) {
    console.log(sale.id, sale.marketHashName, sale.usdCents);
  }
  after = page.cursor;
}
```

Pass `after` with the same game and filters on the next poll. The API keeps
an hour of sales. An older cursor raises an `APIError` with status 410 and code
`SALES_STREAM_RESET`. Omit `after` to start again, accepting the gap.

Free and Developer subscriptions get one page per game every 60 seconds,
up to 1,000 sales. Without `after`, they start five minutes back. On a 429,
wait `RateLimitError.retryAfterSeconds` before resuming. Pro and Enterprise
start at the oldest sale held and can set `limit` from 1 to 1,000 (default 500).
Both transports take `markets`, `minPriceCents` and `lanes`. The default is
`["feed"]`. Use `["feed", "history"]` to include sales first seen in a market's
sale history.

On Pro and Enterprise, continue from the poll's cursor over the WebSocket.
Without `after`, the socket starts with new sales only.

```ts
const controller = new AbortController();
await client.sales.stream(
  { ...filter, after },
  {
    signal: controller.signal,
    onMessage(message) {
      if (message.type === "sales") {
        for (const sale of message.sales) console.log(sale.id, sale.usdCents);
      }
      if (message.type === "reset") console.warn("Sales cursor expired");
    },
  },
);
```

`onMessage` receives each `hello`, `sales`, `cursor` and `reset` in order.
The client waits for async handlers and reconnects from the last processed
`sales` or `cursor` position. A reset or close code 4009 starts a new stream
without `after`. Close code 4003 raises a `PermissionError`. A handler error
stops the stream. Call `controller.abort()` to stop it yourself. For Node.js
before 22, supply a [WebSocket factory](#keeping-a-copy-current).

## Daily sales file

Pro and Enterprise plans can download every item's observed sales for one closed
UTC day. `sales.daily()` decompresses the gzip NDJSON file and returns its rows.

```ts
const day = await client.sales.daily({ game: "cs2", date: "2026-11-26" });

for (const row of day.rows) {
  // row.count is null when the market did not state one. That is not zero.
}

if (!day.final && day.etag) {
  const update = await client.sales.daily({
    game: "cs2",
    date: "2026-11-26",
    ifNoneMatch: day.etag,
  });
  if (update !== null) {
    // The final build replaced the provisional file.
  }
}
```

A day is first built provisional at about 06:10 UTC the next day (`final: false`)
and rebuilt once as final at about 18:10 UTC the day after, with the sales that
arrived late.
`receivedThrough` is the archive receipt time the file covers. Sales rows
(`evidence: "sales"`) count observed sales; points rows (`evidence: "points"`) carry
a market's own statistics. Rows from different markets are never added together,
and an item or market without a row is unknown for the day. Files are kept for 31
days; an older or future date is a `NotFoundError` or `ValidationError`.

## Sticker and craft sales

Pro and Enterprise plans can search archived CS2 sales on CSFloat and DMarket by
the stickers on the sold item, across every item. Name a `sticker` (a kit id or
part of a name), a `craftTag` (`4x`, `5x`, `same_team`, `holo`, `foil`, `gold`) or
both. `slots` asks for at least that many matching stickers and needs `sticker`.

```ts
const page = await client.sales.crafts({
  sticker: "Katowice 2014",
  slots: 4,
  weapon: "AK-47",
});

page.summary.all; // sales, copies, price and share ranges over every match

for await (const sale of client.sales.craftsEach({ craftTag: "5x" })) {
  // sale.stickerValueShare: the share of the sticker value paid over a plain copy
}
```

Sales come newest first, 50 a page by default and up to 200 with `limit`.
`craftsEach()` follows `nextCursor` with the same filters. The range defaults to
the 90 days before `to` and spans at most 366 days. Each sale carries its float,
seed, phase and stickers with their value at the sale date, never today's price.
`stickerValueShare` is null when the sale's USD price, the plain copy's price or a
sticker value is unknown, and `shareReason` says which. Sales before
`coverageFrom` name no stickers and are not searched.

## Applied stickers

`stickers.applied()` counts the CS2 copies seen with one sticker applied and
needs no key. A copy is one item, paint seed and float, seen on a listing or a
sale; the counts are a lower bound, not the number applied in the game. Applying
a sticker takes it out of loose supply for good, so `looseSupply` gives the
loose sticker's cash listings beside the counts.

```ts
const applied = await client.stickers.applied("Crown (Foil)");

applied.nonSouvenir.copies; // copies ever seen, souvenir items apart
applied.nonSouvenir.listedNow; // copies listed in the last 2 days
applied.nonSouvenir.topItems; // the 10 items it sits on most
applied.firstSeenWeekly.weeks; // copies first seen per week
applied.looseSupply?.listingCount; // loose copies listed now
```

`souvenir` has the same counts for souvenir items, which drop with their
tournament stickers applied. A `backlog` week takes in copies that existed
before a source started, so it is not a count of new applications. A sticker
never seen applied returns zero counts, and the counts update every hour.
Items of a Major from `GET /v2/public/majors/{slug}` carry four of these totals
in `applied`, typed as `MajorApplied`.

`stickers.scrape()` reads the table of what a scraped sticker keeps of its value,
also without a key. Each cell is a scrape band and a band of the loose sticker's
price, with `factor` from 0 to 1, fitted once a day from sales of skins with
stickers. Only cells whose discount held up on held-out sales are listed, and
before the first fit `cells` is empty. A listing's `stickerValue` gives each
slot's `scrapeFactor` from this table and `scrapeAdjustedTotalCents`, the total
with each slot at its price times its factor.

```ts
const scrape = await client.stickers.scrape();

scrape.cells; // { wearAbove, wearAtMost, priceFromCents, priceBelowCents, factor, ... }
listing.stickerValue?.scrapeAdjustedTotalCents; // the sticker value after scrapes
```

## CS2 copy populations

`population.get()` counts the CS2 copies seen of a skin and needs no key. A
copy is one item, paint seed and float to 8 decimals, seen on a listing or a
sale; the counts are a lower bound, not the number in existence. A market hash
name counts that name alone, and a finish such as `★ Karambit | Doppler`
counts every exterior, StatTrak and Souvenir name of it.

```ts
const report = await client.population.get("★ Karambit | Doppler");

for (const variant of report.variants) {
  variant.marketHashName;
  variant.copies.seen; // copies ever seen
  variant.copies.listedNow; // copies listed in the last 30 minutes
  variant.phases; // the same counts per Doppler phase, unknown last
  variant.floatBands; // the same counts per 0.01 float band
}
```

Each count has `seen`, `seen30d`, `seen365d` and `listedNow`. `phases` is null
for a finish without phases. `patternClasses` is null for a finish without CS2
pattern measurements, and `blueBands`, by 10-point playside blue share, is null
for Doppler finishes too. `firstSeenAt` is the earliest sighting, not the
release date, and `venues` lists where counted copies were seen. Seen counts
update once a day.

## Steam exchange rates

`steamFx.current()` returns the rates Steam converts Community Market prices
at, which differ from market rates, and needs no key. Each map is keyed by
Steam's 39 wallet currencies and gives units per 1 USD. Steam changes the rates
about once a day; they are read every 30 minutes from the market medians Steam
shows in each currency, so `ratesLow` and `ratesHigh` bound Steam's exact rate
and `rates` is their midpoint.

```ts
const fx = await client.steamFx.current();
fx.rates.EUR; // EUR per 1 USD
fx.effectiveAt; // when these rates were first seen in use
fx.fresh; // false when no read has confirmed them for 2 hours

const { sets } = await client.steamFx.history({ from: "2026-12-28" });
```

Steam switched to a set after its `changedAfter` and by its `effectiveAt`;
`changedAfter` is null for the first set recorded. `history({ from, to })`
lists every set over the range, oldest first, starting with the one in effect
at `from`, and each set applies until the next one's `effectiveAt`. Each
takes a `Date`, a UTC date, or a date-time with `Z` or an offset. `from`
defaults to 30 days before `to`, `to` defaults to now and stops there, and a
range covers at most 366 days. Recording began on 2026-12-28. `current()` throws `NotFoundError` with
code `STEAM_FX_NOT_FOUND` until the first set is recorded.

## CS2 and Rust item screener

Pro and Enterprise plans can screen every CS2 or Rust item with a cash ask, in a
table per game rebuilt hourly. Each row carries the item's best cash ask and,
when known, its sales, sell speed, 1 and 7-day price moves, supply, risk and
rent. Rust rows have sales, supply and risk only, with
`exterior: "NOT_APPLICABLE"` and null `weaponName` and `rarity`. Bound the
numbers with the `min*` and `max*` filters, pick a price move with `moveClass`,
narrow by `itemType`, `weaponName`, `rarity`, `exterior` and `isStatTrak`, and
rank by `sort`.

```ts
const page = await client.screener.list({
  game: "cs2",
  minSales30d: 50,
  maxAskCents: 5000,
  moveClass: "confirmed",
  sort: "moveChange",
});

page.matched; // rows matching every filter
page.excluded; // rows a bound left out because the value is null

for await (const row of client.screener.listEach({
  game: "cs2",
  itemType: "GLOVE",
})) {
  // row.sellSpeed is null when unknown, and row.missing says why
}
```

A factor without data is null and listed in the row's `missing` with a reason:
`no_data`, `not_per_phase`, `input_unavailable`, `not_in_plan`, or
`not_for_game` for the sell speed, price moves and rent that Rust has none of.
A bound never reads a missing value as zero; it leaves the row out and counts
it in `excluded`.
`moveClass` and the `moveChange` sort read the `moveWindow` move, 7 days by
default. The volatility and drawdown bounds and the risk sorts need the
`item_risk` feature. Rows come 50 a page by default and up to 200 with `limit`;
`listEach()` follows `nextCursor` with the same filters, sort and order.

## Execution check

Pro and Enterprise plans can score their own fills. Each fill is compared with
the 10-minute UTC bucket that holds `executedAt`: the lowest cash ask and the
highest servable cash bid across venues, the fill venue's own quote, and the
median of cash sales within an hour either side. Nothing later than the bucket
is read, and nothing is stored. This scores a day of buys:

```ts
const { results, totals } = await client.execution.check({
  game: "cs2",
  fills: todaysBuys.map((buy) => ({
    item: buy.marketHashName,
    side: "buy",
    venue: buy.market, // a SkinPricer market id such as "dmarket"
    priceUsdCents: buy.priceCents, // or price: { amount: "13.10", currency: "EUR" }
    quantity: buy.quantity,
    executedAt: buy.boughtAt,
    reference: buy.orderId,
  })),
});

for (const result of results) {
  if (result.unscoredReason !== null) continue; // too_old, unknown_item, ...
  result.vsBestBps; // bps above the best ask; negative means you paid less
  result.bestAsk; // { market, priceCents } of the cheapest cash ask
  result.vsSaleMedianBps; // against the sale median, null without one
}

totals; // per venue and side: overBestCents, medianVsBestBps, p90VsBestBps
```

`vsBestBps` is positive when a buy paid more than the best ask or a sell got
less than the best bid. A fill that cannot be scored keeps its place in
`results` with null scores, never 0, and `unscoredReason` says why; the other
fills are still scored. Fills older than 90 days are `too_old`. A native
`price` is converted at the rate of the fill's UTC day, and net bids use the API
key's fee profile. One request takes 1 to 2,000 fills and costs 15 rate-limit
units per started 100.

## Unboxing EV and rare pulls

`client.unboxing` values one opening of a CS2 case or other container on every
paid plan. `id` is a container id, canonical item id or catalog slug.
`valuation()` returns the odds of every outcome with its fresh net cash bid, the
EV, NAV and payoff statistics. `rarePulls` lists the special copies of the
covert, knife and glove finishes: pattern classes, Doppler phases, premium seeds
and float tails, each with its odds and value.

```ts
const v = await client.unboxing.valuation("kilowatt-case");

v.statistics?.expectedProceedsCents; // EV of one opening, in cents
v.evWithRarePulls; // EV plus what confirmed premiums add
for (const pull of v.rarePulls ?? []) {
  pull.label; // names the class, phase, seeds or float range
  pull.oneInOpens; // 1 in this many openings
  pull.valueCents; // null when nothing priced it
  pull.status; // counted, not_counted or not_priced
}
```

Only `counted` pulls add to `evWithRarePulls`; the plain EV in `statistics`
stays unchanged. A `not_priced` pull has no published premium, which is not a
value of zero. `nav()` returns the same response. `simulate(id, { n, seed })`
adds the sampled payoffs of `n` single openings. `keyCostCents` replaces the
assumed key price on all three.

`index()` returns the unboxing index, a snapshot of every container built every
five minutes. `rarePulls({ minValueCents, sort })` ranks its containers by the
chance per opening of a special copy worth at least `minValueCents`
(`sort: "chance"`), or by the share of `evWithRarePulls` those copies add
(`sort: "share"`). Pulls can overlap, so `chance` is an upper bound.
`summary(id)` needs no key: it returns one container's index numbers and its
three most valuable special copies in `topRarePulls`.

## CSFloat auctions

`client.auctions` reads CS2 auctions on CSFloat, on every paid plan.
`ending()` lists the live auctions that end within `hours` (1 to 24, default
24), soonest first. Each one has its top bid, bid count, starting price,
minimum next bid, end time and an estimate of what the copy should fetch.

```ts
const { feed, auctions } = await client.auctions.ending({
  hours: 6,
  patternClass: "Blue Gem",
  maxPriceCents: 500_000,
});

for (const a of auctions) {
  a.currentBidCents; // null before the first bid
  a.minNextBidCents;
  a.endsAt;
  a.estimate?.estimateCents; // null with estimate.estimateReason
}
feed.coveredUntil; // the last poll listed every auction ending before this
```

The estimate is the plain copy's price plus the larger of its published float
and seed premiums, never their sum. It is taken once, when the auction enters
the 24-hour window. `estimateReason` is `no_premium` when no premium is
published for the copy, `no_plain_price` or `item_not_found`. `estimate` itself
is null for a minute or two until the auction is valued. Filter by `item`,
`minPriceCents`, `maxPriceCents`, `phase`, `patternClass`, `maxFloatRank` (1 is
the lowest float seen for the item), `craftTag` and `limit` (1 to 500, default
100).

`results(item)` returns one item's CSFloat auction sales over the last 60
closed days, newest first. Each sale has the item's CSFloat buy-now median over
the 7 days before the sale day, null under 5 sales, and `ratio`, the sale price
divided by that median. A sale's `kinds` are `low_float`, `premium_pattern`,
`doppler_gem`, `sticker_craft` or `plain`. The response's `kinds` has one row
per kind with its sale count, median and 90th percentile ratio, and the share
of sales above 1.5 times the median.

## CS2 patterns by paint seed

`catalog.get()` and `catalog.getBySlug()` read one CS2 catalog item. They send
no key, though the client still needs one to be constructed. With a `paintSeed` from 0 to 1000, a Case Hardened finish or Marble Fade
knife comes back with that seed's measurements from the game files:
`patternClass` (such as `Blue Gem` or `Fire & Ice`), the playside and backside
blue, gold and purple percentages, and the blade tip percentages of a Marble
Fade.

```ts
const { data } = await client.catalog.getBySlug(
  "ak-47-case-hardened-field-tested",
  { paintSeed: 661 },
);
data.patternClass; // "Blue Gem"
data.bluePct; // playside blue, 0 to 100
```

Listings from `pricing.listings()`, tier listings included, carry the same
fields for their own seed. A field is null when the seed is unknown, the finish
has no measured patterns or the measurement is missing, and absent from older
responses. `patternMethodVersion` and `patternGameBuild` name the method and the
game files behind a measurement. On Pro and Enterprise, `sales.coverage()`
counts an item's archived sales on each market by `patternClasses`; sales
without a usable seed count under `patternClass: null`.

## Rolling statistics file

Pro and Enterprise plans can download one file per game with every item's 7, 30
and 90-day ask medians and 7, 30, 90, 180 and 365-day sale medians, per market.
`prices.rolling()` decompresses the gzip NDJSON file and returns its rows.

```ts
const file = await client.prices.rolling({ game: "cs2" });

for (const row of file.rows) {
  const week = row.windows["7d"];
  // week.median is null when the window has no value. That is not zero.
}

const update = await client.prices.rolling({
  game: "cs2",
  ifNoneMatch: file.etag ?? undefined,
});
if (update !== null) {
  // A newer build replaced the file.
}
```

Every window ends with `windowEnd`, the last closed UTC day; the file is rebuilt
at about 06:40 UTC daily. Ask rows (`kind: "ask"`) take the median of each day's
lowest ask on the market, and `count` is the days that had one. Sales rows
(`evidence: "sales"`) take the exact median of the market's sales in its
`currency`; points rows (`evidence: "points"`) take the unit-weighted median of the
market's own price history, and `count` is units. `median` is decimal text in the
row's `currency`, and `usdCentsMedian` converts it at the rate of `fxDate`, or is
null without one. `completeness` says whether a window is `complete`, a
`lower_bound` because markets do not report every sale, or a `partial_window` that
starts before the market was captured. Rows from different markets or evidence are
never combined, and an item or market without a row is unknown. Before the first
build the API answers 503 with `Retry-After`, which arrives as a `ServerError`.

## Daily closing quotes files

Pro and Enterprise plans can download one file per closed UTC day with every item's
lowest and closing ask and highest and closing bid on every market. `prices.daily()`
decompresses the gzip NDJSON file and returns its rows, and `prices.dailyDays()`
lists the days there are files for, oldest first, with each file's `version`.

A `version` changes only when the file's content does: when late rows arrive or
when old prices are corrected. To build a copy, load every listed day once and keep
its version. After that, list the days once a day and download only the days whose
version differs from the one you hold. That adds the new day and replaces any
corrected one.

```ts
const held = new Map<string, string>(); // `${game}:${date}` → version, kept with your copy

async function update(game: "cs2" | "rust") {
  const { days } = await client.prices.dailyDays({ game });
  for (const day of days) {
    const key = `${game}:${day.date}`;
    if (held.get(key) === day.version) continue;
    const file = await client.prices.daily(
      { game, date: day.date },
      { timeoutMs: 120_000 },
    );
    // Replace every row you hold for this game and day with file.rows.
    held.set(key, file.version ?? day.version);
  }
}
```

Each row is one item on one market. Prices are whole USD cents, and null is
unknown, never zero. `askLowUsdCents` is the day's lowest ask, and
`askCloseUsdCents` the lowest ask in the day's last 10-minute interval with one,
which starts at `askCloseAt`; the bid fields mirror them with the highest bid.
Markets without bids have null bid fields, and a market with no reading for an item
that day has no row. Closing prices start on 2026-11-28 for CS2 and 2026-12-03 for
Rust; earlier rows carry only the low and high.

A day is first built at about 01:00 UTC the next day (`final: false`) and confirmed
as final 24 hours later. `from` and `to` (`YYYY-MM-DD`) narrow the list, and each
market's `hoursWithReadings` says in how many of the day's hours it was read, or is
null where that is unknown. Both methods take `ifNoneMatch` and return `null` for an
unchanged file or list. A day without a file is a `NotFoundError`; today or a later
date is a `ValidationError`.

## Configuration

```ts
const client = new SkinpricerClient({
  apiKey: "sk_live_...", // required
  baseUrl: "https://pricing.skinpricer.com/v1", // default
  timeoutMs: 30_000, // per attempt, including the body download
  authScheme: "Bearer", // or 'ApiKey'
  retry: { maxRetries: 2 }, // or `false` to disable
  headers: { "X-Tenant": "acme" }, // extra headers (Authorization is not overridable)
  // fetch: customFetch,          // bring your own fetch
  // webSocket: (url, headers) => new WebSocket(url, { headers }), // for prices.stream() and sales.stream()
});
```

## Resources

| Namespace                | Methods                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| `client.pricing`         | `get`, `listings`                                                                         |
| `client.history`         | `get`, `byMarket`                                                                         |
| `client.nbbo`            | `get`, `depth`                                                                            |
| `client.aggregations`    | `minPrices`, `maxOrders`, `minPricesAll`, `maxOrdersAll`                                  |
| `client.items`           | `search`, `searchEach`, `all`                                                             |
| `client.status`          | `freshness`, `marketLatency`                                                              |
| `client.arbitrage`       | `opportunities`                                                                           |
| `client.recommendations` | `get`                                                                                     |
| `client.marketAnalytics` | `get`                                                                                     |
| `client.attributePrices` | `latest`, `latestEach`, `history`                                                         |
| `client.buff163`         | `latest`, `latestEach`, `latestAll`, `history`                                            |
| `client.floatPremium`    | `get`, `bands`                                                                            |
| `client.inventory`       | `valueCopies`                                                                             |
| `client.liquidity`       | `get`, `summary`, `batch`, `bulk`, `manifest`                                             |
| `client.markets`         | `health`                                                                                  |
| `client.schema`          | `snapshot`, `get`, `changes`, `changesEach`                                               |
| `client.prices`          | `latestAll`, `outOfStock`, `rolling`, `daily`, `dailyDays`, `changes`, `stream`, `mirror` |
| `client.sales`           | `changes`, `poll`, `stream`, `daily`, `coverage`, `crafts`, `craftsEach`                  |
| `client.catalog`         | `get`, `getBySlug`                                                                        |
| `client.screener`        | `list`, `listEach`                                                                        |
| `client.stickers`        | `applied`, `scrape`                                                                       |
| `client.execution`       | `check`                                                                                   |
| `client.unboxing`        | `valuation`, `nav`, `simulate`, `index`, `rarePulls`, `summary`                           |
| `client.auctions`        | `ending`, `results`                                                                       |
| `client.population`      | `get`                                                                                     |
| `client.steamFx`         | `current`, `history`                                                                      |

`client.forGame(game)` has its own set of methods, listed under [CS2 and Rust](#cs2-and-rust).

Response fields are camelCase (`marketHashName`, `updatedAt`). The API no longer
sends the snake_case aliases (`market_hash_name`, `updated_at`) that SDK 0.5.0
still typed.

HTTP methods accept an optional trailing `RequestOptions` (`{ signal, timeoutMs, retry }`).

### BUFF163 float buckets

[`examples/buff163-snapshot.ts`](examples/buff163-snapshot.ts) calls
`client.buff163.latestAll()` once. It prints each bucket's float bounds and
whether each bound is inclusive, the ask and bid in CNY fen (1/100 yuan),
and the mean ask in both CNY fen and USD cents. After `pnpm install`, set
`SKINPRICER_API_KEY` in your environment and run the example from the repository root.

```bash
pnpm exec esbuild examples/buff163-snapshot.ts --bundle --platform=node --format=esm | node --input-type=module
```

`avgAskOriginalPriceCents` and `avgAskCents` describe the same reading of
the 10 lowest asks, or all asks if fewer than 10 are listed. Older readings
can have only the USD mean. A bid-only bucket has a null ask and null means.

### CS2 float premiums

On Pro and Enterprise, use the default client to estimate a skin's premium
from past sales or read its band table.

```ts
const marketHashName = "AK-47 | Redline (Field-Tested)";
const estimate = await client.floatPremium.get({
  marketHashName,
  float: 0.152,
});
const bands = await client.floatPremium.bands({ marketHashName });
```

Both methods accept an optional Doppler `phase`. The estimate defaults to
`market: "dmarket_sell_listing"`. If the API has no estimate, `premium` is
`null` and `reason` says why. The band table includes each market with data
for the item.

### CS2 seed premiums

The SDK exports these types for JSON from the public pricing routes.

| Route                                      | Type                                               |
| ------------------------------------------ | -------------------------------------------------- |
| `GET /v2/public/seed-premium`              | `SeedPremiumFinishResponse`                        |
| `GET /v2/public/seed-premium/{seed}`       | `SeedPremiumSeedResponse`                          |
| `GET /v2/public/seed-premium/seeds/{seed}` | `SeedLookupResponse`                               |
| `GET /v2/public/underpriced-patterns`      | `UnderpricedPatternsResponse`                      |
| `/v2/public/copy-checks`                   | `CopyCheckSeedFields`, `CopyCheckPopulationFields` |

Each row in a finish's `seeds` array or a lookup's `result` describes one
paint seed, a Fade percentage range or a pattern class. When `pooling` is
`pattern_class`, both `seed` and `fadeRange` on the row are null. The row can
name the class in `patternClass`, list its `memberSeeds` and give copy and
sale counts by market in `venues`. A class that fails its own test keeps
those counts with a null `premiumMultiplier` and `range`.

### CS2 copy valuation

On a paid plan, `client.inventory.valueCopies()` prices up to 200 exact
copies in one request. Each copy names an item by market hash name, slug or
canonical id, with an optional `float`, `paintSeed`, Doppler `phase` and your
own `reference`.

```ts
const { results } = await client.inventory.valueCopies([
  {
    item: "AK-47 | Redline (Field-Tested)",
    float: 0.1523,
    paintSeed: 661,
    reference: "a1",
  },
  { item: "★ Karambit | Doppler (Factory New)", phase: "Phase 2" },
]);

for (const result of results) {
  if (result.error !== null) console.log(result.reference, result.error.code);
  else console.log(result.reference, result.copy.cashOut?.netCents);
}
```

`results` has one entry per copy, in the order sent. An entry that cannot be
priced has `copy: null` and an `error` with a `code` such as `not_found` or
`float_outside_wear`; the other entries are still priced. A list that is
empty or longer than 200 is rejected whole with a `ValidationError`.

`bestBid`, `cashOut`, `bestAsk` and `saleMedian7d` are prices of a plain copy
of the item. `floatPremium` and `seedPremium` say what this copy's float and
paint seed add to, or take from, `plainPriceCents`. They are two estimates of
the same copy, so never add them together, and neither is included in the
prices. When a premium is `null`, `floatPremiumReason` or `seedPremiumReason`
says why. Stickers and charms are not priced.

`seedPremium.source` names the sales behind the estimate, either DMarket's
alone or DMarket's and CSFloat's. When the estimate pools sales by Case
Hardened or Marble Fade class, `seedPremium.patternClass` names the class,
such as `Blue Gem` or `Fire & Ice`. Older responses can omit it.

`bestMatchingBid` is the highest fresh cash bid this exact copy can fill, gross,
with `netCents` after the seller's fees. Its `conditions` list the phase,
paint seed and float range (`floatMin` inclusive, `floatMax` exclusive) the bid
requires; all `null` means a bid open to any copy. A copy attribute that is
unknown meets no condition. When it is `null`, `bestMatchingBidReason` is
`no_fresh_bid` or `unavailable`.

`population` counts the copies of the skin seen in this copy's group: its
Doppler phase when known, else its seed's pattern class, else every copy of the
market hash name. `seenInGroup` is the N of "1 of N seen", `copySeen` says
whether this exact copy is among them, and `floatRank` of `floatRankOf` ranks
its float, 1 for the lowest. When it is `null`, `populationReason` is
`not_counted` or `population_unavailable`. Copy checks carry the same two
fields, typed as `CopyCheckPopulationFields`; checks saved before them lack
both. Each call costs 5 units of the
per-minute limit. See [`examples/value-copies.ts`](examples/value-copies.ts).

## Error handling

```ts
import {
  SkinpricerError,
  AuthenticationError,
  FeatureNotAvailableError,
  RateLimitError,
  NotFoundError,
} from "@skinpricer/sdk";

try {
  await client.nbbo.get({ marketHashName: "AWP | Asiimov (Field-Tested)" });
} catch (err) {
  if (err instanceof RateLimitError) {
    console.log(`Rate limited — retry after ${err.retryAfterSeconds}s`);
  } else if (err instanceof FeatureNotAvailableError) {
    console.log("Your plan does not include this endpoint.");
  } else if (err instanceof AuthenticationError) {
    console.log("Invalid or inactive API key.");
  } else if (err instanceof NotFoundError) {
    console.log("Item not tracked.");
  } else if (err instanceof SkinpricerError) {
    console.log(`API error ${err.status}: ${err.message}`);
  }
}
```

A `ValidationError` (400) lists each rejected field or parameter in `messages`.
Errors from an API response carry its `requestId`; include it when you report a
problem.

## Rate-limit metadata

Methods return the response data directly. Rate-limit headers and status are attached as
non-enumerable metadata — read them with `getMeta`:

```ts
import { getMeta } from "@skinpricer/sdk";

const nbbo = await client.nbbo.get({ id: "clx123" });
const meta = getMeta(nbbo);
console.log(meta?.rateLimit.remaining, meta?.rateLimit.resetSeconds);
```

## Retries and timeouts

By default the client retries a GET request after a network error, a timeout, a 429
or a 5xx, up to `retry.maxRetries` times (default 2) with exponential backoff capped
at `retry.maxDelayMs` (default 8,000 ms). When the response sends `Retry-After`, the
retry waits that long instead, unless `retry.respectRetryAfter` is `false`. A
`Retry-After` longer than `retry.maxDelayMs` ends the retries, and the call throws
the error at once. Other methods, such as the POST behind `history.batch()`, are
retried only when `retry.retryOnMethods` includes them.

`timeoutMs` (default 30,000 ms) limits each attempt, from sending the request until
the whole body has been downloaded and parsed, and a timed-out attempt is retried
from the start. A call can therefore take up to `maxRetries + 1` times `timeoutMs`
plus the backoff, not counting time spent in `autoThrottle` waits or hooks. The
large downloads, `prices.latestAll()`, `buff163.latestAll()`, `prices.rolling()`,
`prices.daily()` and `sales.daily()`, can
run past 30 seconds on a slow connection and then download again from the start, so
give them a larger `timeoutMs`:

```ts
const latest = await client.prices.latestAll(
  { game: "cs2" },
  { timeoutMs: 120_000 },
);
```

Pass an `AbortSignal` to cancel a call, including its retries:

```ts
const controller = new AbortController();
setTimeout(() => controller.abort(), 1_000);

await client.items.all({ signal: controller.signal, timeoutMs: 5_000 });
```

## Power features

**Typed markets** — `markets` filters autocomplete the known market ids while still accepting any string:

```ts
import { KNOWN_MARKETS } from "@skinpricer/sdk";
await client.pricing.get(name, { markets: ["csfloat", "buff163"] }); // ↖ autocompleted
```

**Auto-pagination** — iterate every result without managing pages or cursors:

```ts
for await (const item of client.items.searchEach({ search: "AK-47" })) {
  console.log(item.name);
}
// cursor-based endpoints too:
for await (const bucket of client.attributePrices.latestEach({
  canonicalItemId,
})) {
  /* … */
}
```

**Auto-batching** — `minPricesAll` / `maxOrdersAll` transparently chunk >100 ids (the server cap) with bounded concurrency and merge the results:

```ts
const { items } = await client.aggregations.minPricesAll(thousandsOfIds, {
  concurrency: 5,
});
```

`minPrices` / `maxOrders` also accept `marketHashNames` instead of `ids` (provide either one):

```ts
await client.aggregations.minPrices({
  marketHashNames: ["AK-47 | Redline (Field-Tested)"],
});
```

**Proactive rate-limit throttling** (opt-in) — when a response reports `X-RateLimit-Remaining: 0`, the client waits for the window to reset instead of firing a request that is guaranteed to 429:

```ts
const client = new SkinpricerClient({ apiKey, autoThrottle: true });
```

**Observability hooks** — for logging, metrics, and tracing (hook errors never break a request):

```ts
const client = new SkinpricerClient({
  apiKey,
  hooks: {
    onRequest: ({ method, url, attempt }) =>
      log.debug({ method, url, attempt }),
    onResponse: ({ status, rateLimit }) =>
      metrics.record(status, rateLimit.remaining),
    onRetry: ({ attempt, delayMs, status }) =>
      log.warn(`retry #${attempt + 1} in ${delayMs}ms (status ${status})`),
  },
});
```

**Deprecation notices** — when a response carries a `Deprecation` header, the
client warns once per deprecated feature and process with `console.warn`, giving
the `Sunset` date and the `rel="deprecation"` link resolved against `baseUrl`.
Set `hooks.onDeprecation` to send the notice elsewhere instead:

```ts
const client = new SkinpricerClient({
  apiKey,
  hooks: {
    onDeprecation: ({ url, sunset, link }) =>
      log.warn({ url, sunset, link }, "deprecated Skinpricer API feature"),
  },
});
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the checks to run before opening a pull
request.

## License

MIT
