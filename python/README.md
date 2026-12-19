# skinpricer

Typed Python client for the [Skinpricer](https://skinpricer.com) pricing API: current
and historical CS2 and Rust market prices, NBBO, order-book depth, liquidity, item
schemas, all-item snapshots and their change feed. It covers the same routes as the
TypeScript SDK, [`@skinpricer/sdk`](https://www.npmjs.com/package/@skinpricer/sdk).

- Sync and async clients with the same methods.
- Every response is typed as a `TypedDict` that mirrors the JSON the API sends, so
  editors and type checkers know each field. Keys keep the API's camelCase names.
- Typed errors: `AuthenticationError`, `RateLimitError`, `FeatureNotAvailableError`
  and more.
- Timeouts, retries with backoff that honour `Retry-After`, and rate-limit metadata.

## Install

```bash
pip install skinpricer
# for WebSocket streams: pip install 'skinpricer[stream]'
```

Requires Python 3.10 or later. The client is built on `httpx`.

## Quick start

```python
import os

from skinpricer import SkinpricerClient

with SkinpricerClient(os.environ["SKINPRICER_API_KEY"]) as client:
    price = client.pricing.get("AK-47 | Redline (Field-Tested)", markets=["csfloat", "buff163"])
    print(price["name"], price["aggregate"]["minPrice"])  # integer USD cents

    for market in client.markets.health():
        print(market["id"], market["status"])
```

The async client has the same resources and methods:

```python
import asyncio
import os

from skinpricer import AsyncSkinpricerClient


async def main() -> None:
    async with AsyncSkinpricerClient(os.environ["SKINPRICER_API_KEY"]) as client:
        price = await client.pricing.get("AK-47 | Redline (Field-Tested)")
        print(price["bestAsk"])


asyncio.run(main())
```

Prices are integer USD cents and timestamps are ISO-8601 strings, as the API sends
them. Methods take snake_case keyword arguments (`market_hash_name`, `per_page`), and
`from_` stands for the API's `from` parameter.

## CS2 and Rust

The client's default resources call the CS2 v1 API. Select a game for the v2 API:

```python
rust = client.for_game("rust")
cs2 = client.for_game("cs2")

price = rust.pricing.get("Tempered AK47")
history = rust.history.by_market("Tempered AK47", interval="HOUR_1", listing_type="SELL_OFFER")
liquidity = rust.liquidity.get("Tempered AK47", market="skinport")
euro = cs2.pricing.get("AK-47 | Redline (Field-Tested)", currency="EUR")
```

| Resource    | Game-scoped methods for CS2 and Rust            |
| ----------- | ----------------------------------------------- |
| `pricing`   | `get`, `listings`                               |
| `history`   | `get`, `by_market`, `batch`                     |
| `items`     | `search`, `search_each`                         |
| `nbbo`      | `get`, `depth`                                  |
| `liquidity` | `get`, `summary`, `batch`                       |
| `schema`    | `snapshot`, `get`, `changes`, `changes_each`    |
| `markets`   | `health`                                        |

Game-scoped `pricing.get`, `nbbo.get`, `history.get`, `history.by_market` and
`history.batch`, and `prices.latest_all`, take an optional `currency` such as
`"EUR"`. Every price in the response is then an integer in that currency's minor
unit, converted at the rate in `fx`.

## Methods of the default client

| Resource           | Methods                                                         |
| ------------------ | --------------------------------------------------------------- |
| `pricing`          | `get`, `listings`                                               |
| `history`          | `get`, `by_market`                                              |
| `nbbo`             | `get`, `depth`                                                  |
| `aggregations`     | `min_prices`, `max_orders`, `min_prices_all`, `max_orders_all`  |
| `items`            | `search`, `search_each`, `all`                                  |
| `status`           | `freshness`, `market_latency`                                   |
| `arbitrage`        | `opportunities`                                                 |
| `recommendations`  | `get`                                                           |
| `market_analytics` | `get`                                                           |
| `attribute_prices` | `latest`, `history`, `latest_each`                              |
| `buff163`          | `latest`, `history`, `latest_each`                              |
| `float_premium`    | `get`, `bands`                                                  |
| `inventory`        | `value_copies`                                                  |
| `liquidity`        | `get`, `summary`, `batch`, `bulk`, `manifest`                   |
| `markets`          | `health`                                                        |
| `schema`           | `snapshot`, `get`, `changes`, `changes_each`                    |
| `prices`           | `latest_all`, `out_of_stock`, `rolling`, `daily`, `daily_days`, `changes`, `stream`, `mirror` |
| `sales`            | `changes`, `poll`, `stream`, `daily`, `coverage`, `crafts`, `crafts_each` |
| `catalog`          | `get`, `get_by_slug`                                            |
| `screener`         | `list`, `list_each`                                             |
| `stickers`         | `applied`, `scrape`                                             |
| `execution`        | `check`                                                         |
| `unboxing`         | `valuation`, `nav`, `simulate`, `index`, `rare_pulls`, `summary` |
| `auctions`         | `ending`, `results`                                             |

The `*_each` methods are generators (async generators on the async client) that walk
every page. `min_prices_all` and `max_orders_all` split any number of ids into
requests of 100 and run up to `concurrency` (default 5) at a time.

`inventory.value_copies(copies)` prices up to 200 exact CS2 copies, each a dict with
`item` and optional `float`, `paintSeed`, `phase` and `reference`. It returns one result
per copy in the same order: either `copy` or, for an entry that cannot be priced, `error`.
A copy's `floatPremium` and `seedPremium` are two estimates of the same copy over
`plainPriceCents`, so never add them together.
For Case Hardened and Marble Fade, `seedPremium` can include `patternClass`
when the estimate pools sales for a class such as `Blue Gem` or `Fire & Ice`.

`skinpricer.types` also describes the public seed premium responses in
`SeedPremiumFinishResponse`, `SeedPremiumSeedResponse` and `SeedLookupResponse`,
finder listings in `UnderpricedPatternsResponse` and the seed fields of a
copy check in `CopyCheckSeedFields`. With `pattern_class` pooling, a row can
keep its class and sales counts even when `premiumMultiplier` and `range`
are both `None`.

## Conditional reads

`prices.latest_all`, `prices.rolling`, `prices.daily`, `prices.daily_days`,
`sales.daily`, `schema.snapshot`, `liquidity.bulk` and `liquidity.manifest` take
`if_none_match`. Pass the ETag of the copy you hold; when nothing changed the API
answers 304 and the method returns `None` without a body.

```python
from skinpricer import get_meta

snapshot = client.prices.latest_all(game="cs2")
etag = get_meta(snapshot).headers["etag"]

newer = client.prices.latest_all(game="cs2", if_none_match=etag)
if newer is None:
    print("unchanged")
```

## The price change feed

`prices.mirror()` keeps a local copy of the `latest_all()` snapshot current from the
change feed. `sync()` catches up over HTTP; `stream()` follows the WebSocket at
`/v2/prices/stream` until you stop it, reconnecting from its cursor and reloading
the snapshot after a reset.

```python
import threading

mirror = client.prices.mirror(game="cs2", markets=["csfloat"])
mirror.sync()
print(len(mirror), mirror.item("some-canonical-item-id"))

stop = threading.Event()
mirror.stream(stop=stop, on_link=lambda link: print(link["to"], len(link["changes"])))
```

On the async client, `stop` is an `asyncio.Event`, or cancel the task. For your own
protocol handling, `prices.stream()` returns the open WebSocket connection, and
`prices.changes()` reads up to 20 links after a cursor.

## Live sales

`sales.changes()` reads one page of sales in the order Skinpricer received them.
`sales.poll()` yields pages until `complete` is true. Save the cursor after
processing each page, even if no sales matched. Pass it as `after` on the next
poll with the same game and filters.

```python
cursor = None
for page in client.sales.poll(game="cs2", after=cursor, min_price_cents=500):
    for sale in page["sales"]:
        print(sale["market"], sale["marketHashName"], sale["usdCents"])
    cursor = page["cursor"]
```

All plans can poll. Free and Developer share one response per subscription
and game every 60 seconds. On a 429, wait `RateLimitError.retry_after_seconds`
and resume from the last processed cursor. A cursor older than an hour raises
`APIError` with status 410 and code `SALES_STREAM_RESET`. Omit `after` to start
again with the sales still available.

On Pro and Enterprise, continue over the WebSocket with the same cursor.
Without `after` it starts with new sales. Both transports accept `markets`,
`lanes` and `min_price_cents`. The default lane is `feed`. Include `history`
for sales first seen in a market's sale history.

```python
import threading

stop = threading.Event()
client.sales.stream(game="cs2", after=cursor, min_price_cents=500, on_message=print, stop=stop)
```

`on_message` receives each `hello`, `sales`, `cursor` and `reset` message. The
client reconnects from the last processed cursor. A reset means a gap in the
stream, so it reconnects without a cursor. Call `stop.set()` to finish. On
the async client, use `async for` with `poll()` and `await` with `stream()`.
Its stop event is an `asyncio.Event`, and it awaits async handlers in order.

## Response metadata

`get_meta(result)` returns the status, request id, rate-limit headers and all headers
of the response a result came from:

```python
meta = get_meta(price)
print(meta.request_id, meta.rate_limit.remaining, meta.rate_limit.month.remaining)
```

## Errors

Every error derives from `SkinpricerError`. Error responses raise `APIError`
subclasses that carry `status`, `code`, `request_id` and `response_body`:

| Status | Error                                                         |
| ------ | ------------------------------------------------------------- |
| 400    | `ValidationError` (`messages` lists each rejected field)       |
| 401    | `AuthenticationError`                                         |
| 403    | `FeatureNotAvailableError` for a plan gate, else `PermissionDeniedError` |
| 404    | `NotFoundError`                                               |
| 429    | `RateLimitError` (`retry_after_seconds`, `limit`, `remaining`) |
| 5xx    | `ServerError`                                                 |

`NetworkError` (and its subclass `RequestTimeoutError`) means no response arrived,
and `ParseError` that a successful body could not be parsed.

## Timeouts and retries

```python
from skinpricer import RetryConfig, SkinpricerClient

client = SkinpricerClient(
    api_key,
    timeout=10.0,  # seconds; None turns it off
    retry=RetryConfig(max_retries=4, max_delay=20.0),  # or retry=False
    auto_throttle=True,  # wait when the minute quota is used up
)
price = client.pricing.get("AK-47 | Redline (Field-Tested)", options={"timeout": 2.0, "retry": False})
```

By default a GET that fails with 429, a 5xx status or a network error is retried twice
with jittered exponential backoff (0.25 s base, 8 s cap). A `Retry-After` header sets
the wait instead; when it asks for longer than `max_delay` the error is raised at once.
POST requests are not retried.

Pass `http_client=httpx.Client(...)` (or `httpx.AsyncClient`) to configure proxies,
connection limits or event hooks yourself. The client then leaves closing it to you.

## Deprecation notices

When a response carries a `Deprecation` header, the client logs a warning on the `skinpricer` logger once per deprecated feature and process, with the `Sunset` date and the `rel="deprecation"` link resolved against `base_url`. Configure that logger to route or silence the notices.

## Development

```bash
uv sync
uv run pytest
uv run mypy
uv run ruff check
```

`src/skinpricer/types.py` is generated from the TypeScript types by
`node scripts/generate-python-types.mjs` in the repository root, and
`src/skinpricer/_sync` from `src/skinpricer/_async` by `python scripts/unasync.py`.
Edit the sources, then regenerate.
