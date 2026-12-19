from __future__ import annotations

import asyncio
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pytest

from skinpricer import APIError, ConfigurationError, ParseError, RateLimitError, get_meta

from .conftest import Reply, make_async_client, make_client

V1 = "https://pricing.skinpricer.com/v1"
V2 = "https://pricing.skinpricer.com/v2"
NAME = "AK-47 | Redline (Field-Tested)"
ENCODED = "AK-47%20%7C%20Redline%20(Field-Tested)"
WHEN = datetime(2026, 11, 1, 12, 30, tzinfo=timezone.utc)

# (resource path, args, kwargs, method, url, JSON body)
ROUTES: list[tuple[str, tuple[Any, ...], dict[str, Any], str, str, Any]] = [
    (
        "pricing.get",
        (NAME,),
        {"markets": ["csfloat", "buff163"]},
        "GET",
        f"{V1}/pricing/{ENCODED}?markets=csfloat%2Cbuff163",
        None,
    ),
    ("pricing.listings", (NAME,), {"limit": 50}, "GET", f"{V1}/pricing/{ENCODED}/listings?limit=50", None),
    (
        "history.get",
        (NAME,),
        {
            "from_": WHEN,
            "to": "2026-11-02",
            "interval": "HOUR_1",
            "listing_type": "SALE_HISTORY",
            "basis": "cash_venue_windows_v1",
        },
        "GET",
        f"{V1}/pricing/{ENCODED}/history?from=2026-11-01T12%3A30%3A00.000Z&to=2026-11-02&listingType=SALE_HISTORY"
        "&interval=HOUR_1&basis=cash_venue_windows_v1",
        None,
    ),
    (
        "history.by_market",
        (NAME,),
        {"markets": ["csfloat"], "sales_window": "7d"},
        "GET",
        f"{V1}/pricing/{ENCODED}/history/markets?markets=csfloat&salesWindow=7d",
        None,
    ),
    (
        "nbbo.get",
        (),
        {"market_hash_name": NAME},
        "GET",
        f"{V1}/nbbo?marketHashName=AK-47+%7C+Redline+%28Field-Tested%29",
        None,
    ),
    ("nbbo.depth", (), {"id": "cm1", "depth": 5}, "GET", f"{V1}/nbbo/depth?id=cm1&depth=5", None),
    (
        "aggregations.min_prices",
        (),
        {"ids": ["a", "b"], "markets": ["csfloat"]},
        "GET",
        f"{V1}/aggregations/min-prices?ids=a%2Cb&markets=csfloat",
        None,
    ),
    (
        "aggregations.max_orders",
        (),
        {"market_hash_names": ["x"]},
        "GET",
        f"{V1}/aggregations/max-orders?marketHashNames=x",
        None,
    ),
    (
        "items.search",
        (),
        {"search": "redline", "page": 2, "per_page": 50},
        "GET",
        f"{V1}/items?search=redline&page=2&perPage=50",
        None,
    ),
    ("items.all", (), {}, "GET", f"{V1}/items/all", None),
    ("status.freshness", (), {}, "GET", f"{V1}/status/freshness", None),
    ("status.market_latency", (), {}, "GET", f"{V1}/status/market-latency", None),
    (
        "arbitrage.opportunities",
        (),
        {"limit": 10, "min_spread_bps": 200, "min_notional_cents": 0, "sort": "spreadBps", "candidate_limit": 1000},
        "GET",
        f"{V1}/arbitrage/opportunities?limit=10&minSpreadBps=200&minNotionalCents=0&sort=spreadBps&candidateLimit=1000",
        None,
    ),
    (
        "arbitrage.opportunities",
        (),
        {"min_notional": 1500},
        "GET",
        f"{V1}/arbitrage/opportunities?minNotionalCents=1500",
        None,
    ),
    (
        "arbitrage.opportunities",
        (),
        {"sort": "riskAdjusted", "min_risk_adjusted_spread_bps": -500},
        "GET",
        f"{V1}/arbitrage/opportunities?sort=riskAdjusted&minRiskAdjustedSpreadBps=-500",
        None,
    ),
    ("recommendations.get", (NAME,), {}, "GET", f"{V1}/recommendations/{ENCODED}", None),
    (
        "market_analytics.get",
        (NAME,),
        {"window_hours": 24},
        "GET",
        f"{V1}/market-analytics/{ENCODED}?windowHours=24",
        None,
    ),
    (
        "attribute_prices.latest",
        (),
        {"canonical_item_id": "cm1", "attributes": ["float", "fade"], "cursor": "c1", "markets": ["buff163"]},
        "GET",
        f"{V1}/attribute-prices/latest?canonicalItemId=cm1&attributes=float%2Cfade&cursor=c1&markets=buff163",
        None,
    ),
    (
        "attribute_prices.history",
        (),
        {"bucket_ids": ["b1", "b2"], "granularity": "1h", "from_": "2026-11-01"},
        "GET",
        f"{V1}/attribute-prices/history?bucketIds=b1%2Cb2&from=2026-11-01&granularity=1h",
        None,
    ),
    (
        "buff163.latest",
        (),
        {"market_hash_name": "x", "limit": 5},
        "GET",
        f"{V1}/markets/buff163/latest?marketHashName=x&limit=5",
        None,
    ),
    ("buff163.latest_all", (), {}, "GET", f"{V1}/markets/buff163/latest/all", None),
    ("buff163.history", (), {"bucket_id": "b1"}, "GET", f"{V1}/markets/buff163/history?bucketId=b1", None),
    (
        "float_premium.get",
        (NAME,),
        {"float_": 0.15, "market": "dmarket_sell_listing"},
        "GET",
        f"{V1}/float-premium?marketHashName=AK-47+%7C+Redline+%28Field-Tested%29&float=0.15&market=dmarket_sell_listing",
        None,
    ),
    (
        "float_premium.bands",
        ("x",),
        {"phase": "Phase 2"},
        "GET",
        f"{V1}/float-premium/bands?marketHashName=x&phase=Phase+2",
        None,
    ),
    (
        "liquidity.get",
        (NAME,),
        {"ask_price": 1500, "market": "skinport"},
        "GET",
        f"{V1}/liquidity/{ENCODED}?askPrice=1500&market=skinport",
        None,
    ),
    ("liquidity.summary", (NAME,), {}, "GET", f"{V1}/liquidity/summary/{ENCODED}", None),
    (
        "sales.crafts",
        (),
        {
            "sticker": "Katowice 2014",
            "craft_tag": "holo",
            "slots": 4,
            "weapon": "AK-47",
            "market_hash_name": NAME,
            "markets": ["csfloat", "dmarket"],
            "from_": "2026-11-01",
            "to": WHEN,
            "limit": 100,
            "cursor": "c1",
        },
        "GET",
        f"{V2}/sales/crafts?sticker=Katowice+2014&craftTag=holo&slots=4&weapon=AK-47"
        "&marketHashName=AK-47+%7C+Redline+%28Field-Tested%29&markets=csfloat%2Cdmarket"
        "&from=2026-11-01&to=2026-11-01T12%3A30%3A00.000Z&limit=100&cursor=c1",
        None,
    ),
    (
        "screener.list",
        (),
        {
            "game": "cs2",
            "min_ask_cents": 1000,
            "max_sale_median_7d_vs_30d": 0.1,
            "min_sales_30d": 20,
            "max_sold_within_24h": 0.9,
            "min_listing_change_30d": -20,
            "max_rent_share": 0.002,
            "move_class": "unconfirmed",
            "move_window": 1,
            "item_type": "SKIN",
            "weapon_name": "AK-47",
            "rarity": "Covert",
            "exterior": "FIELD_TESTED",
            "is_stat_trak": False,
            "sort": "moveChange",
            "order": "asc",
            "limit": 200,
            "cursor": "c1",
        },
        "GET",
        f"{V2}/screener?game=cs2&minAskCents=1000&maxSaleMedian7dVs30d=0.1&minSales30d=20&maxSoldWithin24h=0.9"
        "&minListingChange30d=-20&maxRentShare=0.002&moveClass=unconfirmed&moveWindow=1&itemType=SKIN"
        "&weaponName=AK-47&rarity=Covert&exterior=FIELD_TESTED&isStatTrak=false&sort=moveChange&order=asc"
        "&limit=200&cursor=c1",
        None,
    ),
    (
        "inventory.value_copies",
        ([{"item": NAME, "float": 0.15, "paintSeed": 661, "reference": "a"}],),
        {},
        "POST",
        f"{V2}/inventory/copies",
        {"copies": [{"item": NAME, "float": 0.15, "paintSeed": 661, "reference": "a"}]},
    ),
    (
        "execution.check",
        (),
        {
            "game": "rust",
            "fills": [{"item": NAME, "side": "buy", "priceUsdCents": 1450, "executedAt": "2026-12-16T14:03:12Z"}],
        },
        "POST",
        f"{V2}/execution-check?game=rust",
        {"fills": [{"item": NAME, "side": "buy", "priceUsdCents": 1450, "executedAt": "2026-12-16T14:03:12Z"}]},
    ),
    (
        "liquidity.batch",
        (["a", "b"],),
        {"market": "csfloat"},
        "POST",
        f"{V1}/liquidity/batch",
        {"marketHashNames": ["a", "b"], "market": "csfloat"},
    ),
    ("liquidity.bulk", (), {}, "GET", f"{V1}/liquidity/items", None),
    ("liquidity.manifest", (), {}, "GET", f"{V1}/liquidity/items/manifest", None),
    ("markets.health", (), {}, "GET", "https://api.skinpricer.com/v1/markets/health", None),
    (
        "catalog.get",
        ("cm1",),
        {"paint_seed": 0, "lang": "de"},
        "GET",
        "https://api.skinpricer.com/v1/catalog/items/cm1?lang=de&paintSeed=0",
        None,
    ),
    (
        "catalog.get_by_slug",
        ("ak-47-case-hardened-field-tested",),
        {"paint_seed": 1000},
        "GET",
        "https://api.skinpricer.com/v1/catalog/items/by-slug/ak-47-case-hardened-field-tested?paintSeed=1000",
        None,
    ),
    (
        "sales.coverage",
        (),
        {"slug": "ak-47-redline-field-tested", "markets": ["csfloat", "skinport"], "from_": "2026-12-08"},
        "GET",
        f"{V2}/sales/coverage?slug=ak-47-redline-field-tested&markets=csfloat%2Cskinport&from=2026-12-08",
        None,
    ),
    (
        "stickers.applied",
        ("Sticker | Crown (Foil)",),
        {},
        "GET",
        f"{V2}/public/applied-stickers?sticker=Sticker+%7C+Crown+%28Foil%29",
        None,
    ),
    ("stickers.scrape", (), {}, "GET", f"{V2}/public/sticker-scrape", None),
    (
        "unboxing.valuation",
        ("kilowatt-case",),
        {"key_cost_cents": 0},
        "GET",
        f"{V1}/containers/kilowatt-case/unboxing-ev?keyCostCents=0",
        None,
    ),
    ("unboxing.nav", ("a/b",), {}, "GET", f"{V1}/containers/a%2Fb/nav", None),
    (
        "unboxing.simulate",
        ("kilowatt-case",),
        {"n": 500, "seed": 7},
        "GET",
        f"{V1}/containers/kilowatt-case/simulate?n=500&seed=7",
        None,
    ),
    ("unboxing.index", (), {}, "GET", f"{V1}/index/unboxing-ev", None),
    (
        "unboxing.rare_pulls",
        (),
        {"min_value_cents": 100000, "sort": "share"},
        "GET",
        f"{V1}/index/unboxing-rare-pulls?minValueCents=100000&sort=share",
        None,
    ),
    (
        "unboxing.summary",
        ("kilowatt-case",),
        {},
        "GET",
        f"{V1}/public/containers/kilowatt-case/unboxing-summary",
        None,
    ),
    (
        "auctions.ending",
        (),
        {
            "hours": 6,
            "phase": "Ruby",
            "pattern_class": "Blue Gem",
            "max_float_rank": 50,
            "craft_tag": "4x",
            "min_price_cents": 0,
        },
        "GET",
        f"{V2}/auctions/ending?hours=6&minPriceCents=0&phase=Ruby&patternClass=Blue+Gem&maxFloatRank=50&craftTag=4x",
        None,
    ),
    ("auctions.ending", (), {}, "GET", f"{V2}/auctions/ending", None),
    (
        "auctions.results",
        (NAME,),
        {},
        "GET",
        f"{V2}/auctions/results?item=AK-47+%7C+Redline+%28Field-Tested%29",
        None,
    ),
    ("schema.snapshot", (), {}, "GET", f"{V1}/schema", None),
    ("schema.get", ("a/b",), {}, "GET", f"{V1}/schema/items/a%2Fb", None),
    ("schema.changes", (), {"since": 12, "limit": 100}, "GET", f"{V1}/schema/changes?since=12&limit=100", None),
    (
        "prices.latest_all",
        (),
        {"game": "cs2", "currency": "EUR", "include": "priceLevels"},
        "GET",
        f"{V2}/prices/latest?game=cs2&currency=EUR&include=priceLevels",
        None,
    ),
    (
        "prices.out_of_stock",
        (),
        {"game": "rust", "limit": 100, "offset": 200},
        "GET",
        f"{V2}/prices/out-of-stock?game=rust&limit=100&offset=200",
        None,
    ),
    (
        "prices.daily_days",
        (),
        {"game": "rust", "from_": "2026-11-01", "to": "2026-11-30"},
        "GET",
        f"{V2}/prices/daily/days?game=rust&from=2026-11-01&to=2026-11-30",
        None,
    ),
    (
        "prices.changes",
        (),
        {
            "game": "cs2",
            "since": 'W/"abc"',
            "markets": ["csfloat", "skinport"],
            "items": ["cm1"],
            "sides": ["ask"],
            "best": True,
        },
        "GET",
        f"{V2}/prices/latest/changes?game=cs2&since=W%2F%22abc%22&markets=csfloat%2Cskinport&items=cm1&sides=ask&best=true",
        None,
    ),
    (
        "rust.pricing.get",
        ("Tempered AK47",),
        {"currency": "EUR"},
        "GET",
        f"{V2}/pricing/Tempered%20AK47?currency=EUR&game=rust",
        None,
    ),
    ("rust.pricing.listings", ("Tempered AK47",), {}, "GET", f"{V2}/pricing/Tempered%20AK47/listings?game=rust", None),
    ("rust.history.get", ("x",), {"currency": "EUR"}, "GET", f"{V2}/pricing/x/history?currency=EUR&game=rust", None),
    (
        "rust.history.by_market",
        ("x",),
        {"interval": "DAY_1"},
        "GET",
        f"{V2}/pricing/x/history/markets?interval=DAY_1&game=rust",
        None,
    ),
    (
        "cs2.history.batch",
        (["a", "b"],),
        {"from_": WHEN, "interval": "DAY_1", "currency": "EUR"},
        "POST",
        f"{V2}/pricing/history/batch?game=cs2",
        {"items": ["a", "b"], "from": "2026-11-01T12:30:00.000Z", "interval": "DAY_1", "currency": "EUR"},
    ),
    ("rust.items.search", (), {"search": "ak"}, "GET", f"{V2}/items?search=ak&game=rust", None),
    ("rust.nbbo.get", (), {"id": "r1", "currency": "GBP"}, "GET", f"{V2}/nbbo?id=r1&currency=GBP&game=rust", None),
    ("rust.nbbo.depth", (), {"id": "r1"}, "GET", f"{V2}/nbbo/depth?id=r1&game=rust", None),
    ("rust.liquidity.get", ("x",), {"market": "rusttm"}, "GET", f"{V2}/liquidity/x?market=rusttm&game=rust", None),
    ("rust.liquidity.summary", ("x",), {}, "GET", f"{V2}/liquidity/summary/x?game=rust", None),
    ("rust.liquidity.batch", (["x"],), {}, "POST", f"{V2}/liquidity/batch?game=rust", {"marketHashNames": ["x"]}),
    ("rust.schema.snapshot", (), {}, "GET", f"{V2}/schema?game=rust", None),
    ("rust.schema.get", ("tempered-ak47",), {}, "GET", f"{V2}/schema/items/tempered-ak47?game=rust", None),
    (
        "rust.schema.changes",
        (),
        {"since": "2026-11-01"},
        "GET",
        f"{V2}/schema/changes?since=2026-11-01&game=rust",
        None,
    ),
    ("rust.markets.health", (), {}, "GET", "https://api.skinpricer.com/v2/markets/health?game=rust", None),
]


def resolve(client: Any, path: str) -> Any:
    parts = path.split(".")
    if parts[0] in ("cs2", "rust"):
        client = client.for_game(parts.pop(0))
    for part in parts:
        client = getattr(client, part)
    return client


def check(recorder: Any, method: str, url: str, body: Any) -> None:
    (call,) = recorder.calls
    assert call.method == method
    assert str(call.url) == url
    assert json.loads(call.content) == body if body is not None else call.content == b""


@pytest.mark.parametrize(("path", "args", "kwargs", "method", "url", "body"), ROUTES, ids=[r[0] for r in ROUTES])
def test_sync_route(path: str, args: tuple[Any, ...], kwargs: dict[str, Any], method: str, url: str, body: Any) -> None:
    client, recorder = make_client(Reply(json={"ok": True}))
    result = resolve(client, path)(*args, **kwargs)
    check(recorder, method, url, body)
    assert result == {"ok": True}
    assert get_meta(result) is not None


@pytest.mark.parametrize(("path", "args", "kwargs", "method", "url", "body"), ROUTES, ids=[r[0] for r in ROUTES])
def test_async_route(
    path: str, args: tuple[Any, ...], kwargs: dict[str, Any], method: str, url: str, body: Any
) -> None:
    client, recorder = make_async_client(Reply(json={"ok": True}))
    result = asyncio.run(resolve(client, path)(*args, **kwargs))
    check(recorder, method, url, body)
    assert result == {"ok": True}


def test_every_typescript_route_has_a_python_method() -> None:
    root = Path(__file__).resolve().parents[2]

    def normalize(path: str) -> str:
        return re.sub(r"\$?\{[^}]*\}", "{}", path)

    ts_paths = {
        normalize(match)
        for source in (root / "src" / "resources").glob("*.ts")
        for match in re.findall(r"path:\s*[\"`](/[^\"`]*)[\"`]", source.read_text())
    }
    py_source = (root / "python" / "src" / "skinpricer" / "_async" / "resources.py").read_text()
    py_paths = {normalize(match) for match in re.findall(r"\"(/[a-z0-9{}_\-/().]*)\"", py_source)}
    assert len(ts_paths) >= 30
    assert ts_paths - py_paths == set()


def test_headers() -> None:
    client, recorder = make_client(headers={"X-Extra": "1", "Authorization": "ignored"})
    client.pricing.get("x")
    client.markets.health()
    authed, keyless = recorder.calls
    assert authed.headers["authorization"] == "Bearer test-key"
    assert authed.headers["accept"] == "application/json"
    assert authed.headers["x-extra"] == "1"
    assert authed.headers["user-agent"].startswith("skinpricer-python/")
    assert authed.headers["x-skinpricer-client"] == authed.headers["user-agent"]
    assert "authorization" not in keyless.headers


def test_api_key_auth_scheme_and_gateway_prefix() -> None:
    client, recorder = make_client(auth_scheme="ApiKey", base_url="https://gw.example.com/skinpricer/v1/")
    client.pricing.get("x")
    client.for_game("cs2").pricing.get("x")
    client.markets.health()
    assert recorder.calls[0].headers["authorization"] == "ApiKey test-key"
    assert recorder.urls == [
        "https://gw.example.com/skinpricer/v1/pricing/x",
        "https://gw.example.com/skinpricer/v2/pricing/x?game=cs2",
        "https://api.skinpricer.com/v1/markets/health",
    ]


def test_staging_public_host_is_derived() -> None:
    client, recorder = make_client(base_url="https://pricing.staging.example.com/v1")
    client.markets.health()
    assert recorder.urls == ["https://api.staging.example.com/v1/markets/health"]


def test_if_none_match_returns_none_on_304() -> None:
    client, recorder = make_client(Reply(status=304, headers={"etag": 'W/"v1"'}))
    assert client.prices.latest_all(game="cs2", if_none_match='W/"v1"') is None
    assert client.schema.snapshot(if_none_match="e") is None
    assert client.liquidity.bulk(if_none_match="e") is None
    assert client.liquidity.manifest(if_none_match="e") is None
    assert client.prices.daily_days(game="cs2", if_none_match="e") is None
    assert client.buff163.latest_all(if_none_match="e") is None
    assert recorder.calls[0].headers["if-none-match"] == 'W/"v1"'


def test_meta() -> None:
    client, _ = make_client(
        Reply(
            json=[{"id": "csfloat"}],
            headers={
                "x-request-id": "req-1",
                "x-ratelimit-limit": "120",
                "x-ratelimit-remaining": "119",
                "x-ratelimit-reset": "30",
                "x-ratelimit-remaining-month": "9000",
                "etag": '"e"',
            },
        )
    )
    rows = client.markets.health()
    assert rows == [{"id": "csfloat"}]
    meta = get_meta(rows)
    assert meta is not None
    assert (meta.status, meta.request_id, meta.headers["etag"]) == (200, "req-1", '"e"')
    assert (meta.rate_limit.limit, meta.rate_limit.remaining, meta.rate_limit.reset_seconds) == (120, 119, 30)
    assert meta.rate_limit.month.remaining == 9000
    assert get_meta({"plain": "dict"}) is None


def test_invalid_arguments() -> None:
    client, recorder = make_client()
    with pytest.raises(ConfigurationError):
        client.pricing.get("..")
    with pytest.raises(ConfigurationError):
        client.liquidity.get("items")
    with pytest.raises(ConfigurationError):
        client.for_game("dota2")
    with pytest.raises(ConfigurationError):
        make_client(base_url="ftp://example.com")
    assert recorder.calls == []


def test_search_each_walks_pages() -> None:
    page = lambda n, nxt: Reply(json={"data": [{"name": f"item{n}"}], "pagination": {"nextPage": nxt}})  # noqa: E731
    client, recorder = make_client(page(1, 2), page(2, 3), page(3, None))
    assert [item["name"] for item in client.items.search_each(search="ak")] == ["item1", "item2", "item3"]
    assert recorder.urls[-1] == f"{V1}/items?search=ak&page=3"


def test_cursor_iterators_stop_on_a_repeated_cursor() -> None:
    client, recorder = make_client(
        Reply(json={"items": [1], "nextCursor": "c1"}),
        Reply(json={"items": [2], "nextCursor": "c1"}),
    )
    assert list(client.attribute_prices.latest_each()) == [1, 2]
    client, recorder = make_client(
        Reply(json={"items": [1], "nextCursor": "c1", "hasMore": True}),
        Reply(json={"items": [2], "nextCursor": "c2", "hasMore": False}),
    )
    assert list(client.schema.changes_each(since=5)) == [1, 2]
    assert recorder.urls == [f"{V1}/schema/changes?since=5", f"{V1}/schema/changes?since=5&cursor=c1"]


def test_poll_follows_the_cursor_even_when_no_sales_match() -> None:
    client, recorder = make_client(
        Reply(json={"sales": [], "cursor": "12-1", "complete": False}),
        Reply(json={"sales": [{"id": "12-2"}], "cursor": "13-0", "complete": True}),
    )
    pages = list(
        client.sales.poll(
            game="cs2",
            after="10-0",
            markets=["skinport", "marketcsgo"],
            lanes=["feed", "history"],
            min_price_cents=0,
            limit=10,
        )
    )
    assert [page["cursor"] for page in pages] == ["12-1", "13-0"]
    assert pages[-1]["sales"][0]["id"] == "12-2"
    assert recorder.urls == [
        f"{V2}/sales/stream/changes?game=cs2&after={cursor}&markets=skinport%2Cmarketcsgo&lanes=feed%2Chistory&minPriceCents=0&limit=10"
        for cursor in ("10-0", "12-1")
    ]


def test_sales_poll_rejects_an_incomplete_page_without_progress() -> None:
    client, recorder = make_client(Reply(json={"sales": [], "cursor": "12-1", "complete": False}))
    with pytest.raises(ParseError):
        list(client.sales.poll(game="rust", after="12-1"))
    assert len(recorder.calls) == 1


def test_sales_poll_leaves_the_last_page_available_when_the_next_request_is_rate_limited() -> None:
    async def run() -> None:
        client, recorder = make_async_client(
            Reply(json={"sales": [], "cursor": "12-1", "complete": False}),
            Reply(429, json={}, headers={"retry-after": "60"}),
            Reply(410, json={"success": False, "error": {"code": "SALES_STREAM_RESET"}}),
        )
        pages = client.sales.poll(game="rust")
        assert (await anext(pages))["cursor"] == "12-1"
        with pytest.raises(RateLimitError) as rate:
            await anext(pages)
        assert rate.value.retry_after_seconds == 60
        assert recorder.urls == [
            f"{V2}/sales/stream/changes?game=rust",
            f"{V2}/sales/stream/changes?game=rust&after=12-1",
        ]
        with pytest.raises(APIError) as expired:
            await client.sales.changes(game="rust", after="1-0")
        assert (expired.value.status, expired.value.code) == (410, "SALES_STREAM_RESET")

    asyncio.run(run())


def test_crafts_each_follows_next_cursor() -> None:
    client, recorder = make_client(
        Reply(json={"sales": [1], "nextCursor": "c1"}),
        Reply(json={"sales": [2], "nextCursor": None}),
    )
    assert list(client.sales.crafts_each(craft_tag="5x")) == [1, 2]
    assert recorder.urls == [f"{V2}/sales/crafts?craftTag=5x", f"{V2}/sales/crafts?craftTag=5x&cursor=c1"]


def test_screener_list_each_follows_next_cursor() -> None:
    client, recorder = make_client(
        Reply(json={"items": [1], "nextCursor": "c1"}),
        Reply(json={"items": [2], "nextCursor": None}),
    )
    assert list(client.screener.list_each(game="cs2", sort="askCents")) == [1, 2]
    assert recorder.urls == [
        f"{V2}/screener?game=cs2&sort=askCents",
        f"{V2}/screener?game=cs2&sort=askCents&cursor=c1",
    ]


def test_screener_list_reads_rust() -> None:
    client, recorder = make_client(Reply(json={"game": "rust", "items": [], "nextCursor": None}))
    assert client.screener.list(game="rust", min_sales_30d=5)["game"] == "rust"
    assert recorder.urls == [f"{V2}/screener?game=rust&minSales30d=5"]


def test_async_iterators() -> None:
    client, _ = make_async_client(
        Reply(json={"items": [1], "nextCursor": "c1"}),
        Reply(json={"items": [2], "nextCursor": None}),
    )

    async def collect() -> list[Any]:
        return [item async for item in client.buff163.latest_each()]

    assert asyncio.run(collect()) == [1, 2]


def test_min_prices_all_batches_by_100() -> None:
    ids = [f"id{i}" for i in range(250)]
    client, recorder = make_client(
        Reply(json={"items": ["a"]}), Reply(json={"items": ["b"]}), Reply(json={"items": ["c"]})
    )
    result = client.aggregations.min_prices_all(ids, concurrency=1)
    assert result == {"items": ["a", "b", "c"]}
    assert [len(str(call.url.params["ids"]).split(",")) for call in recorder.calls] == [100, 100, 50]
    assert client.aggregations.max_orders_all([]) == {"items": []}

    async_client, async_recorder = make_async_client(Reply(json={"items": ["x"]}))
    assert asyncio.run(async_client.aggregations.max_orders_all(ids)) == {"items": ["x", "x", "x"]}
    assert len(async_recorder.calls) == 3
