from __future__ import annotations

import json
from collections.abc import AsyncIterator, Mapping, Sequence
from datetime import datetime
from typing import Any, Literal, overload

from .._core import (
    FileReader,
    HttpMethod,
    RequestInput,
    RequestOptions,
    assert_path_segments,
    attach_meta,
    encode_path_segment,
    read_prices_daily_file,
    read_prices_rolling_file,
    read_sales_daily_file,
    scoped,
)
from .._errors import ConfigurationError, NetworkError, ParseError, PermissionDeniedError, SkinpricerError
from .._mirror_copy import CLOSE_KEY_NOT_ADMITTED, CLOSE_RESET, MAX_FAILED_OPENS, reconnect_delay
from ..types import (
    AllItemsResponse,
    AppliedStickerResponse,
    ArbitrageOpportunitiesResponse,
    ArbitrageSort,
    AttributeGranularity,
    AttributeHistoryResponse,
    AttributeLatestResponse,
    AttributePriceItem,
    AttributeType,
    AuctionResultsResponse,
    AuctionsEndingResponse,
    Buff163AttributeHistoryResponse,
    Buff163AttributeLatestResponse,
    Buff163AttributePriceItem,
    CatalogItemResponse,
    CopyInput,
    CopyValuationResponse,
    CraftSale,
    CraftSalesResponse,
    CraftSaleVenue,
    Currency,
    CurrentPriceResponse,
    DopplerPhase,
    ExecutionCheckResponse,
    ExecutionFill,
    FloatPremiumBandsResponse,
    FloatPremiumEstimateResponse,
    FloatPremiumMarket,
    FreshnessResponse,
    Game,
    HistoryListingTypeInput,
    ItemMaxOrders,
    ItemMinPrices,
    ItemPriceListResponse,
    LatestPricesChangesResponse,
    LatestPricesFeedSide,
    LatestPricesResponse,
    LiquidityBatchResponse,
    LiquidityBulkManifest,
    LiquidityBulkResponse,
    LiquidityMarketForGame,
    LiquidityResponse,
    LiquiditySummaryResponse,
    ListingStickerCraftTag,
    MarketAnalyticsResponse,
    MarketHealthResponse,
    MarketLatencyResponse,
    MaxOrdersResponse,
    MinPricesResponse,
    NbboDepthResponse,
    NbboResponse,
    OutOfStockResponse,
    PriceHistoryBatchResponse,
    PriceHistoryByMarketResponse,
    PriceHistoryInterval,
    PriceHistoryResponse,
    PricesDailyDaysResponse,
    PricesDailyFile,
    PricesRollingFile,
    PricingListingsResponse,
    RecommendationResponse,
    SaleHistoryBasis,
    SalesCoverageResponse,
    SalesDailyFile,
    SalesHistoryWindow,
    SalesStreamChangesResponse,
    SalesStreamLane,
    SalesStreamMessage,
    SchemaChangesResponse,
    SchemaItem,
    SchemaItemResponse,
    SchemaSnapshotResponse,
    ScreenerExterior,
    ScreenerItemType,
    ScreenerMoveClass,
    ScreenerResponse,
    ScreenerRow,
    ScreenerSort,
    StickerScrapeResponse,
    UnboxingIndexSnapshot,
    UnboxingRarePullRanking,
    UnboxingRarePullSort,
    UnboxingSimulationResponse,
    UnboxingSummary,
    UnboxingValuation,
)
from ._http import AsyncHttpClient
from ._io import (
    MessageHandler,
    StopEvent,
    WebSocketClosed,
    close_websocket,
    gather_limited,
    handle_message,
    receive,
    sleep,
)
from .mirror import AsyncLatestPricesMirror

TimeValue = datetime | str

_MAX_IDS_PER_REQUEST = 100
_DEFAULT_BATCH_CONCURRENCY = 5


class AsyncResource:
    """Base of every resource namespace."""

    _api_version: str | None = None

    def __init__(self, http: AsyncHttpClient, game: Game | None = None) -> None:
        self._http = http
        self._game = game

    def _request(
        self,
        method: HttpMethod,
        path: str,
        query: Mapping[str, Any] | None = None,
        body: Mapping[str, Any] | None = None,
        if_none_match: str | None = None,
        authenticated: bool = True,
        base_url: str | None = None,
    ) -> RequestInput:
        assert_path_segments(path)
        request = RequestInput(method, path, query or {}, body, if_none_match, authenticated, base_url)
        return scoped(request, self._http.config.base_url, self._game, self._api_version)

    async def _call(
        self,
        method: HttpMethod,
        path: str,
        *,
        query: Mapping[str, Any] | None = None,
        body: Mapping[str, Any] | None = None,
        if_none_match: str | None = None,
        authenticated: bool = True,
        base_url: str | None = None,
        options: RequestOptions | None = None,
        read_file: FileReader | None = None,
    ) -> Any:
        request = self._request(method, path, query, body, if_none_match, authenticated, base_url)
        data, meta = await self._http.request(request, options, read_file)
        return attach_meta(data, meta)


class AsyncPricingResource(AsyncResource):
    """Current cross-market pricing for one item."""

    async def get(
        self,
        market_hash_name: str,
        *,
        markets: Sequence[str] | None = None,
        options: RequestOptions | None = None,
    ) -> CurrentPriceResponse:
        """`GET /pricing/{marketHashName}`: the full cross-market snapshot."""
        return await self._call(
            "GET",
            f"/pricing/{encode_path_segment(market_hash_name)}",
            query={"markets": markets},
            options=options,
        )

    async def listings(
        self,
        market_hash_name: str,
        *,
        limit: int | None = None,
        markets: Sequence[str] | None = None,
        options: RequestOptions | None = None,
    ) -> PricingListingsResponse:
        """`GET /pricing/{marketHashName}/listings`: individual listing samples."""
        return await self._call(
            "GET",
            f"/pricing/{encode_path_segment(market_hash_name)}/listings",
            query={"limit": limit, "markets": markets},
            options=options,
        )


class AsyncGamePricingResource(AsyncPricingResource):
    async def get(
        self,
        market_hash_name: str,
        *,
        markets: Sequence[str] | None = None,
        currency: Currency | None = None,
        options: RequestOptions | None = None,
    ) -> CurrentPriceResponse:
        """`GET /v2/pricing/{marketHashName}`, optionally converted to `currency`."""
        return await self._call(
            "GET",
            f"/pricing/{encode_path_segment(market_hash_name)}",
            query={"markets": markets, "currency": currency},
            options=options,
        )


def _history_query(
    from_: TimeValue | None,
    to: TimeValue | None,
    markets: Sequence[str] | None,
    listing_type: HistoryListingTypeInput | None,
    sales_window: SalesHistoryWindow | None,
    interval: PriceHistoryInterval | None,
    basis: SaleHistoryBasis | None = None,
    currency: Currency | None = None,
) -> dict[str, Any]:
    return {
        "from": from_,
        "to": to,
        "markets": markets,
        "listingType": listing_type,
        "salesWindow": sales_window,
        "interval": interval,
        "basis": basis,
        "currency": currency,
    }


class AsyncHistoryResource(AsyncResource):
    """Historical price series for an item."""

    async def get(
        self,
        market_hash_name: str,
        *,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        markets: Sequence[str] | None = None,
        listing_type: HistoryListingTypeInput | None = None,
        sales_window: SalesHistoryWindow | None = None,
        interval: PriceHistoryInterval | None = None,
        basis: SaleHistoryBasis | None = None,
        options: RequestOptions | None = None,
    ) -> PriceHistoryResponse:
        """`GET /pricing/{marketHashName}/history`: the aggregated series."""
        return await self._call(
            "GET",
            f"/pricing/{encode_path_segment(market_hash_name)}/history",
            query=_history_query(from_, to, markets, listing_type, sales_window, interval, basis),
            options=options,
        )

    async def by_market(
        self,
        market_hash_name: str,
        *,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        markets: Sequence[str] | None = None,
        listing_type: HistoryListingTypeInput | None = None,
        sales_window: SalesHistoryWindow | None = None,
        interval: PriceHistoryInterval | None = None,
        options: RequestOptions | None = None,
    ) -> PriceHistoryByMarketResponse:
        """`GET /pricing/{marketHashName}/history/markets`: one series per market."""
        return await self._call(
            "GET",
            f"/pricing/{encode_path_segment(market_hash_name)}/history/markets",
            query=_history_query(from_, to, markets, listing_type, sales_window, interval),
            options=options,
        )


class AsyncGameHistoryResource(AsyncHistoryResource):
    """Game-scoped history, which adds `currency` and the batch read."""

    async def get(
        self,
        market_hash_name: str,
        *,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        markets: Sequence[str] | None = None,
        listing_type: HistoryListingTypeInput | None = None,
        sales_window: SalesHistoryWindow | None = None,
        interval: PriceHistoryInterval | None = None,
        basis: SaleHistoryBasis | None = None,
        currency: Currency | None = None,
        options: RequestOptions | None = None,
    ) -> PriceHistoryResponse:
        """`GET /v2/pricing/{marketHashName}/history`."""
        return await self._call(
            "GET",
            f"/pricing/{encode_path_segment(market_hash_name)}/history",
            query=_history_query(from_, to, markets, listing_type, sales_window, interval, basis, currency),
            options=options,
        )

    async def by_market(
        self,
        market_hash_name: str,
        *,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        markets: Sequence[str] | None = None,
        listing_type: HistoryListingTypeInput | None = None,
        sales_window: SalesHistoryWindow | None = None,
        interval: PriceHistoryInterval | None = None,
        currency: Currency | None = None,
        options: RequestOptions | None = None,
    ) -> PriceHistoryByMarketResponse:
        """`GET /v2/pricing/{marketHashName}/history/markets`."""
        return await self._call(
            "GET",
            f"/pricing/{encode_path_segment(market_hash_name)}/history/markets",
            query=_history_query(from_, to, markets, listing_type, sales_window, interval, None, currency),
            options=options,
        )

    async def batch(
        self,
        items: Sequence[str],
        *,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        interval: PriceHistoryInterval | None = None,
        listing_type: HistoryListingTypeInput | None = None,
        sales_window: SalesHistoryWindow | None = None,
        basis: SaleHistoryBasis | None = None,
        currency: Currency | None = None,
        options: RequestOptions | None = None,
    ) -> PriceHistoryBatchResponse:
        """`POST /v2/pricing/history/batch`: the aggregate series of up to 100 items.

        Entries that do not resolve are listed in `errors`. Items x buckets may not
        exceed 10,000 points (twice the buckets for `SALE_HISTORY`), and a batch in
        10m buckets takes at most 25 items. Each distinct item costs 5 rate-limit units.
        """
        return await self._call(
            "POST",
            "/pricing/history/batch",
            body={
                "items": list(items),
                "from": from_,
                "to": to,
                "interval": interval,
                "listingType": listing_type,
                "salesWindow": sales_window,
                "basis": basis,
                "currency": currency,
            },
            options=options,
        )


class AsyncNbboResource(AsyncResource):
    """Best bid and offer across markets, and aggregated depth."""

    async def get(
        self,
        *,
        id: str | None = None,
        market_hash_name: str | None = None,
        markets: Sequence[str] | None = None,
        options: RequestOptions | None = None,
    ) -> NbboResponse:
        """`GET /nbbo`: pass `id` or `market_hash_name`."""
        return await self._call(
            "GET",
            "/nbbo",
            query={"id": id, "marketHashName": market_hash_name, "markets": markets},
            options=options,
        )

    async def depth(
        self,
        *,
        id: str | None = None,
        market_hash_name: str | None = None,
        markets: Sequence[str] | None = None,
        depth: int | None = None,
        options: RequestOptions | None = None,
    ) -> NbboDepthResponse:
        """`GET /nbbo/depth`: aggregated order-book depth per side."""
        return await self._call(
            "GET",
            "/nbbo/depth",
            query={"id": id, "marketHashName": market_hash_name, "markets": markets, "depth": depth},
            options=options,
        )


class AsyncGameNbboResource(AsyncNbboResource):
    async def get(
        self,
        *,
        id: str | None = None,
        market_hash_name: str | None = None,
        markets: Sequence[str] | None = None,
        currency: Currency | None = None,
        options: RequestOptions | None = None,
    ) -> NbboResponse:
        """`GET /v2/nbbo`, optionally converted to `currency`."""
        return await self._call(
            "GET",
            "/nbbo",
            query={"id": id, "marketHashName": market_hash_name, "markets": markets, "currency": currency},
            options=options,
        )


class AsyncAggregationsResource(AsyncResource):
    async def min_prices(
        self,
        *,
        ids: Sequence[str] | None = None,
        market_hash_names: Sequence[str] | None = None,
        markets: Sequence[str] | None = None,
        options: RequestOptions | None = None,
    ) -> MinPricesResponse:
        """`GET /aggregations/min-prices`: the lowest ask per market for up to 100 items."""
        return await self._call(
            "GET",
            "/aggregations/min-prices",
            query={"ids": ids, "marketHashNames": market_hash_names, "markets": markets},
            options=options,
        )

    async def max_orders(
        self,
        *,
        ids: Sequence[str] | None = None,
        market_hash_names: Sequence[str] | None = None,
        markets: Sequence[str] | None = None,
        options: RequestOptions | None = None,
    ) -> MaxOrdersResponse:
        """`GET /aggregations/max-orders`: the highest buy order per market for up to 100 items."""
        return await self._call(
            "GET",
            "/aggregations/max-orders",
            query={"ids": ids, "marketHashNames": market_hash_names, "markets": markets},
            options=options,
        )

    async def min_prices_all(
        self,
        ids: Sequence[str],
        *,
        markets: Sequence[str] | None = None,
        concurrency: int = _DEFAULT_BATCH_CONCURRENCY,
        options: RequestOptions | None = None,
    ) -> MinPricesResponse:
        """Like `min_prices`, but splits any number of ids into requests of 100."""

        async def fetch(chunk: Sequence[str]) -> list[ItemMinPrices]:
            return (await self.min_prices(ids=chunk, markets=markets, options=options))["items"]

        return {"items": await self._batched(ids, concurrency, fetch)}

    async def max_orders_all(
        self,
        ids: Sequence[str],
        *,
        markets: Sequence[str] | None = None,
        concurrency: int = _DEFAULT_BATCH_CONCURRENCY,
        options: RequestOptions | None = None,
    ) -> MaxOrdersResponse:
        """Like `max_orders`, but splits any number of ids into requests of 100."""

        async def fetch(chunk: Sequence[str]) -> list[ItemMaxOrders]:
            return (await self.max_orders(ids=chunk, markets=markets, options=options))["items"]

        return {"items": await self._batched(ids, concurrency, fetch)}

    async def _batched(self, ids: Sequence[str], concurrency: int, fetch: Any) -> list[Any]:
        chunks = [ids[start : start + _MAX_IDS_PER_REQUEST] for start in range(0, len(ids), _MAX_IDS_PER_REQUEST)]
        batches = await gather_limited(fetch, chunks, concurrency)
        return [item for batch in batches for item in batch]


class AsyncItemSearchResource(AsyncResource):
    """Item search with current pricing."""

    async def search(
        self,
        *,
        search: str | None = None,
        markets: Sequence[str] | None = None,
        page: int | None = None,
        per_page: int | None = None,
        options: RequestOptions | None = None,
    ) -> ItemPriceListResponse:
        """`GET /items`: one page of matching items."""
        return await self._call(
            "GET",
            "/items",
            query={"search": search, "markets": markets, "page": page, "perPage": per_page},
            options=options,
        )

    async def search_each(
        self,
        *,
        search: str | None = None,
        markets: Sequence[str] | None = None,
        page: int | None = None,
        per_page: int | None = None,
        options: RequestOptions | None = None,
    ) -> AsyncIterator[CurrentPriceResponse]:
        """Every matching item, walking the pages from `page`."""
        current = page or 1
        while True:
            result = await self.search(search=search, markets=markets, page=current, per_page=per_page, options=options)
            for item in result["data"]:
                yield item
            next_page = result["pagination"]["nextPage"]
            if next_page is None or next_page <= current:
                return
            current = int(next_page)


class AsyncItemsResource(AsyncItemSearchResource):
    """CS2 item search and the full catalog."""

    async def all(self, *, options: RequestOptions | None = None) -> AllItemsResponse:
        """`GET /items/all`: every tracked item with its latest prices."""
        return await self._call("GET", "/items/all", options=options)


class AsyncStatusResource(AsyncResource):
    async def freshness(self, *, options: RequestOptions | None = None) -> FreshnessResponse:
        """`GET /status/freshness`: per-market data freshness and overall health."""
        return await self._call("GET", "/status/freshness", options=options)

    async def market_latency(self, *, options: RequestOptions | None = None) -> MarketLatencyResponse:
        """`GET /status/market-latency`: fetch-to-ingest latency per market."""
        return await self._call("GET", "/status/market-latency", options=options)


class AsyncArbitrageResource(AsyncResource):
    async def opportunities(
        self,
        *,
        limit: int | None = None,
        min_spread_bps: int | None = None,
        min_notional_cents: int | None = None,
        min_notional: int | None = None,
        sort: ArbitrageSort | None = None,
        min_risk_adjusted_spread_bps: int | None = None,
        markets: Sequence[str] | None = None,
        candidate_limit: int | None = None,
        options: RequestOptions | None = None,
    ) -> ArbitrageOpportunitiesResponse:
        """`GET /arbitrage/opportunities`: ranked cross-market opportunities.

        `min_notional` is a deprecated alias, sent as `minNotionalCents` when `min_notional_cents` is not set.
        """
        return await self._call(
            "GET",
            "/arbitrage/opportunities",
            query={
                "limit": limit,
                "minSpreadBps": min_spread_bps,
                "minNotionalCents": min_notional if min_notional_cents is None else min_notional_cents,
                "sort": sort,
                "minRiskAdjustedSpreadBps": min_risk_adjusted_spread_bps,
                "markets": markets,
                "candidateLimit": candidate_limit,
            },
            options=options,
        )


class AsyncRecommendationsResource(AsyncResource):
    async def get(
        self,
        market_hash_name: str,
        *,
        markets: Sequence[str] | None = None,
        options: RequestOptions | None = None,
    ) -> RecommendationResponse:
        """`GET /recommendations/{marketHashName}`: a suggested price and its confidence."""
        return await self._call(
            "GET",
            f"/recommendations/{encode_path_segment(market_hash_name)}",
            query={"markets": markets},
            options=options,
        )


class AsyncMarketAnalyticsResource(AsyncResource):
    async def get(
        self,
        market_hash_name: str,
        *,
        markets: Sequence[str] | None = None,
        window_hours: int | None = None,
        options: RequestOptions | None = None,
    ) -> MarketAnalyticsResponse:
        """`GET /market-analytics/{marketHashName}`: per-market analytics rows."""
        return await self._call(
            "GET",
            f"/market-analytics/{encode_path_segment(market_hash_name)}",
            query={"markets": markets, "windowHours": window_hours},
            options=options,
        )


class AsyncAttributePricesResource(AsyncResource):
    """Float, fade and tag bucket prices across markets."""

    async def latest(
        self,
        *,
        canonical_item_id: str | None = None,
        market_hash_name: str | None = None,
        attributes: Sequence[AttributeType] | None = None,
        limit: int | None = None,
        cursor: str | None = None,
        markets: Sequence[str] | None = None,
        options: RequestOptions | None = None,
    ) -> AttributeLatestResponse:
        """`GET /attribute-prices/latest`: the latest buckets across markets."""
        return await self._call(
            "GET",
            "/attribute-prices/latest",
            query={
                "canonicalItemId": canonical_item_id,
                "marketHashName": market_hash_name,
                "attributes": attributes,
                "limit": limit,
                "cursor": cursor,
                "markets": markets,
            },
            options=options,
        )

    async def history(
        self,
        *,
        canonical_item_id: str | None = None,
        market_hash_name: str | None = None,
        bucket_id: str | None = None,
        bucket_ids: Sequence[str] | None = None,
        attributes: Sequence[AttributeType] | None = None,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        granularity: AttributeGranularity | None = None,
        limit: int | None = None,
        markets: Sequence[str] | None = None,
        options: RequestOptions | None = None,
    ) -> AttributeHistoryResponse:
        """`GET /attribute-prices/history`: OHLC bucket history."""
        return await self._call(
            "GET",
            "/attribute-prices/history",
            query={
                "canonicalItemId": canonical_item_id,
                "marketHashName": market_hash_name,
                "bucketId": bucket_id,
                "bucketIds": bucket_ids,
                "attributes": attributes,
                "from": from_,
                "to": to,
                "granularity": granularity,
                "limit": limit,
                "markets": markets,
            },
            options=options,
        )

    async def latest_each(
        self,
        *,
        canonical_item_id: str | None = None,
        market_hash_name: str | None = None,
        attributes: Sequence[AttributeType] | None = None,
        limit: int | None = None,
        cursor: str | None = None,
        markets: Sequence[str] | None = None,
        options: RequestOptions | None = None,
    ) -> AsyncIterator[AttributePriceItem]:
        """Every latest bucket item, following `nextCursor`."""
        while True:
            result = await self.latest(
                canonical_item_id=canonical_item_id,
                market_hash_name=market_hash_name,
                attributes=attributes,
                limit=limit,
                cursor=cursor,
                markets=markets,
                options=options,
            )
            for item in result["items"]:
                yield item
            next_cursor = result["nextCursor"]
            if next_cursor is None or next_cursor == cursor:
                return
            cursor = next_cursor


class AsyncBuff163Resource(AsyncResource):
    """Buff163 float, fade and tag bucket prices."""

    async def latest(
        self,
        *,
        canonical_item_id: str | None = None,
        market_hash_name: str | None = None,
        attributes: Sequence[AttributeType] | None = None,
        limit: int | None = None,
        cursor: str | None = None,
        options: RequestOptions | None = None,
    ) -> Buff163AttributeLatestResponse:
        """`GET /markets/buff163/latest`: the latest Buff163 buckets."""
        return await self._call(
            "GET",
            "/markets/buff163/latest",
            query={
                "canonicalItemId": canonical_item_id,
                "marketHashName": market_hash_name,
                "attributes": attributes,
                "limit": limit,
                "cursor": cursor,
            },
            options=options,
        )

    @overload
    async def latest_all(
        self,
        *,
        if_none_match: None = None,
        options: RequestOptions | None = None,
    ) -> Buff163AttributeLatestResponse: ...
    @overload
    async def latest_all(
        self,
        *,
        if_none_match: str,
        options: RequestOptions | None = None,
    ) -> Buff163AttributeLatestResponse | None: ...
    async def latest_all(
        self,
        *,
        if_none_match: str | None = None,
        options: RequestOptions | None = None,
    ) -> Buff163AttributeLatestResponse | None:
        """`GET /markets/buff163/latest/all`: every item and bucket of `latest()` with
        float, fade, tag and phase attributes in one response, rebuilt at most every
        3 minutes. Pass the ETag of the previous snapshot as `if_none_match`: an
        unchanged snapshot returns None."""
        return await self._call(
            "GET",
            "/markets/buff163/latest/all",
            if_none_match=if_none_match,
            options=options,
        )

    async def history(
        self,
        *,
        canonical_item_id: str | None = None,
        market_hash_name: str | None = None,
        bucket_id: str | None = None,
        bucket_ids: Sequence[str] | None = None,
        attributes: Sequence[AttributeType] | None = None,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        granularity: AttributeGranularity | None = None,
        limit: int | None = None,
        options: RequestOptions | None = None,
    ) -> Buff163AttributeHistoryResponse:
        """`GET /markets/buff163/history`: OHLC Buff163 bucket history."""
        return await self._call(
            "GET",
            "/markets/buff163/history",
            query={
                "canonicalItemId": canonical_item_id,
                "marketHashName": market_hash_name,
                "bucketId": bucket_id,
                "bucketIds": bucket_ids,
                "attributes": attributes,
                "from": from_,
                "to": to,
                "granularity": granularity,
                "limit": limit,
            },
            options=options,
        )

    async def latest_each(
        self,
        *,
        canonical_item_id: str | None = None,
        market_hash_name: str | None = None,
        attributes: Sequence[AttributeType] | None = None,
        limit: int | None = None,
        cursor: str | None = None,
        options: RequestOptions | None = None,
    ) -> AsyncIterator[Buff163AttributePriceItem]:
        """Every latest Buff163 bucket item, following `nextCursor`."""
        while True:
            result = await self.latest(
                canonical_item_id=canonical_item_id,
                market_hash_name=market_hash_name,
                attributes=attributes,
                limit=limit,
                cursor=cursor,
                options=options,
            )
            for item in result["items"]:
                yield item
            next_cursor = result["nextCursor"]
            if next_cursor is None or next_cursor == cursor:
                return
            cursor = next_cursor


class AsyncFloatPremiumResource(AsyncResource):
    async def get(
        self,
        market_hash_name: str,
        *,
        float_: float,
        phase: str | None = None,
        market: FloatPremiumMarket | None = None,
        options: RequestOptions | None = None,
    ) -> FloatPremiumEstimateResponse:
        """`GET /float-premium`: the premium of one float value over the item's base price."""
        return await self._call(
            "GET",
            "/float-premium",
            query={"marketHashName": market_hash_name, "float": float_, "phase": phase, "market": market},
            options=options,
        )

    async def bands(
        self,
        market_hash_name: str,
        *,
        phase: str | None = None,
        options: RequestOptions | None = None,
    ) -> FloatPremiumBandsResponse:
        """`GET /float-premium/bands`: the item's float band table per market."""
        return await self._call(
            "GET",
            "/float-premium/bands",
            query={"marketHashName": market_hash_name, "phase": phase},
            options=options,
        )


class AsyncInventoryResource(AsyncResource):
    """CS2 inventory valuation."""

    _api_version = "v2"

    async def value_copies(
        self, copies: Sequence[CopyInput], *, options: RequestOptions | None = None
    ) -> CopyValuationResponse:
        """`POST /v2/inventory/copies`: prices 1 to 200 exact CS2 copies by float, paint seed
        and phase. An entry that cannot be priced gets its own error and the others are still
        priced."""
        return await self._call("POST", "/inventory/copies", body={"copies": list(copies)}, options=options)


class AsyncItemLiquidityResource(AsyncResource):
    """Liquidity and expected time to sell. The single, summary and batch reads are Pro."""

    async def get(
        self,
        market_hash_name: str,
        *,
        ask_price: int | None = None,
        market: LiquidityMarketForGame | None = None,
        options: RequestOptions | None = None,
    ) -> LiquidityResponse:
        """`GET /liquidity/{marketHashName}`: the full liquidity model for one item."""
        return await self._call(
            "GET",
            f"/liquidity/{encode_path_segment(market_hash_name)}",
            query={"askPrice": ask_price, "market": market},
            options=options,
        )

    async def summary(
        self,
        market_hash_name: str,
        *,
        ask_price: int | None = None,
        market: LiquidityMarketForGame | None = None,
        options: RequestOptions | None = None,
    ) -> LiquiditySummaryResponse:
        """`GET /liquidity/summary/{marketHashName}`: the badge-only projection."""
        return await self._call(
            "GET",
            f"/liquidity/summary/{encode_path_segment(market_hash_name)}",
            query={"askPrice": ask_price, "market": market},
            options=options,
        )

    async def batch(
        self,
        market_hash_names: Sequence[str],
        *,
        market: LiquidityMarketForGame | None = None,
        options: RequestOptions | None = None,
    ) -> LiquidityBatchResponse:
        """`POST /liquidity/batch`: score up to 100 items in one call."""
        return await self._call(
            "POST",
            "/liquidity/batch",
            body={"marketHashNames": list(market_hash_names), "market": market},
            options=options,
        )


class AsyncLiquidityResource(AsyncItemLiquidityResource):
    """CS2 liquidity, including the Enterprise whole-catalog exports."""

    async def get(
        self,
        market_hash_name: str,
        *,
        ask_price: int | None = None,
        market: LiquidityMarketForGame | None = None,
        options: RequestOptions | None = None,
    ) -> LiquidityResponse:
        """`GET /liquidity/{marketHashName}`. `"items"` is reserved for `bulk()`."""
        if market_hash_name == "items":
            raise ConfigurationError('"items" is not an item name. Use `bulk()` for the whole-catalog map.')
        return await super().get(market_hash_name, ask_price=ask_price, market=market, options=options)

    @overload
    async def bulk(
        self, *, if_none_match: None = None, options: RequestOptions | None = None
    ) -> LiquidityBulkResponse: ...
    @overload
    async def bulk(
        self, *, if_none_match: str, options: RequestOptions | None = None
    ) -> LiquidityBulkResponse | None: ...
    async def bulk(
        self, *, if_none_match: str | None = None, options: RequestOptions | None = None
    ) -> LiquidityBulkResponse | None:
        """`GET /liquidity/items`. Enterprise: the whole-catalog liquidity map, rebuilt about
        every 10 minutes. Poll `manifest()` and compare `version` before refetching it.
        A matching `if_none_match` ETag returns None."""
        return await self._call("GET", "/liquidity/items", if_none_match=if_none_match, options=options)

    @overload
    async def manifest(
        self, *, if_none_match: None = None, options: RequestOptions | None = None
    ) -> LiquidityBulkManifest: ...
    @overload
    async def manifest(
        self, *, if_none_match: str, options: RequestOptions | None = None
    ) -> LiquidityBulkManifest | None: ...
    async def manifest(
        self, *, if_none_match: str | None = None, options: RequestOptions | None = None
    ) -> LiquidityBulkManifest | None:
        """`GET /liquidity/items/manifest`. Enterprise: a cheap change probe for `bulk()`.
        A matching `if_none_match` ETag returns None."""
        return await self._call("GET", "/liquidity/items/manifest", if_none_match=if_none_match, options=options)


class AsyncMarketsResource(AsyncResource):
    async def health(self, *, options: RequestOptions | None = None) -> MarketHealthResponse:
        """`GET /markets/health`: per-market ingest status. Needs no key."""
        return await self._call(
            "GET",
            "/markets/health",
            authenticated=False,
            base_url=self._http.config.public_base_url,
            options=options,
        )


class AsyncCatalogResource(AsyncResource):
    """CS2 catalog items. Needs no key."""

    async def get(
        self,
        id: str,
        *,
        lang: str | None = None,
        paint_seed: int | None = None,
        options: RequestOptions | None = None,
    ) -> CatalogItemResponse:
        """`GET /v1/catalog/items/{id}`. `paint_seed` (0 to 1000) fills the pattern
        measurements on Case Hardened finishes and Marble Fade knives."""
        return await self._item(f"/catalog/items/{encode_path_segment(id)}", lang, paint_seed, options)

    async def get_by_slug(
        self,
        slug: str,
        *,
        lang: str | None = None,
        paint_seed: int | None = None,
        options: RequestOptions | None = None,
    ) -> CatalogItemResponse:
        """`GET /v1/catalog/items/by-slug/{slug}`, with the parameters of `get`."""
        return await self._item(f"/catalog/items/by-slug/{encode_path_segment(slug)}", lang, paint_seed, options)

    async def _item(
        self, path: str, lang: str | None, paint_seed: int | None, options: RequestOptions | None
    ) -> CatalogItemResponse:
        return await self._call(
            "GET",
            path,
            query={"lang": lang, "paintSeed": paint_seed},
            authenticated=False,
            base_url=self._http.config.public_base_url,
            options=options,
        )


class AsyncSchemaResource(AsyncResource):
    """Item catalog snapshots, single-item lookup and incremental changes."""

    @overload
    async def snapshot(
        self, *, if_none_match: None = None, options: RequestOptions | None = None
    ) -> SchemaSnapshotResponse: ...
    @overload
    async def snapshot(
        self, *, if_none_match: str, options: RequestOptions | None = None
    ) -> SchemaSnapshotResponse | None: ...
    async def snapshot(
        self, *, if_none_match: str | None = None, options: RequestOptions | None = None
    ) -> SchemaSnapshotResponse | None:
        """`GET /schema`: the full catalog. A matching `if_none_match` ETag returns None."""
        return await self._call("GET", "/schema", if_none_match=if_none_match, options=options)

    async def get(self, id_or_name: str, *, options: RequestOptions | None = None) -> SchemaItemResponse:
        """`GET /schema/items/{idOrName}`: one item by canonical id or exact name; v2 also takes its slug."""
        return await self._call("GET", f"/schema/items/{encode_path_segment(id_or_name)}", options=options)

    async def changes(
        self,
        *,
        since: int | str | datetime,
        cursor: str | None = None,
        limit: int | None = None,
        options: RequestOptions | None = None,
    ) -> SchemaChangesResponse:
        """`GET /schema/changes`: one page of items changed after a catalog version or time."""
        return await self._call(
            "GET",
            "/schema/changes",
            query={"since": since, "cursor": cursor, "limit": limit},
            options=options,
        )

    async def changes_each(
        self,
        *,
        since: int | str | datetime,
        cursor: str | None = None,
        limit: int | None = None,
        options: RequestOptions | None = None,
    ) -> AsyncIterator[SchemaItem]:
        """Every changed item, keeping the original `since` while paging."""
        while True:
            result = await self.changes(since=since, cursor=cursor, limit=limit, options=options)
            for item in result["items"]:
                yield item
            next_cursor = result["nextCursor"]
            if not result["hasMore"] or next_cursor is None or next_cursor == cursor:
                return
            cursor = next_cursor


def _feed_query(
    game: Game,
    since: str | None,
    markets: Sequence[str] | None,
    items: Sequence[str] | None,
    sides: Sequence[LatestPricesFeedSide] | None,
    best: bool | None,
) -> dict[str, Any]:
    return {"game": game, "since": since, "markets": markets, "items": items, "sides": sides, "best": best}


class AsyncPricesResource(AsyncResource):
    """All-item price snapshots and their change feed."""

    _api_version = "v2"

    @overload
    async def latest_all(
        self,
        *,
        game: Game,
        currency: Currency | None = None,
        include: Literal["priceLevels"] | None = None,
        if_none_match: None = None,
        options: RequestOptions | None = None,
    ) -> LatestPricesResponse: ...
    @overload
    async def latest_all(
        self,
        *,
        game: Game,
        currency: Currency | None = None,
        include: Literal["priceLevels"] | None = None,
        if_none_match: str,
        options: RequestOptions | None = None,
    ) -> LatestPricesResponse | None: ...
    async def latest_all(
        self,
        *,
        game: Game,
        currency: Currency | None = None,
        include: Literal["priceLevels"] | None = None,
        if_none_match: str | None = None,
        options: RequestOptions | None = None,
    ) -> LatestPricesResponse | None:
        """`GET /v2/prices/latest`. Enterprise: every item of one game with each market's ask
        and bid. `include="priceLevels"` adds the price level fields to every point.
        Pass the ETag of the previous snapshot as `if_none_match`: an unchanged snapshot
        returns None. Read the ETag with `get_meta(snapshot).headers["etag"]`."""
        return await self._call(
            "GET",
            "/prices/latest",
            query={"game": game, "currency": currency, "include": include},
            if_none_match=if_none_match,
            options=options,
        )

    @overload
    async def rolling(
        self, *, game: Game, if_none_match: None = None, options: RequestOptions | None = None
    ) -> PricesRollingFile: ...
    @overload
    async def rolling(
        self, *, game: Game, if_none_match: str, options: RequestOptions | None = None
    ) -> PricesRollingFile | None: ...
    async def rolling(
        self, *, game: Game, if_none_match: str | None = None, options: RequestOptions | None = None
    ) -> PricesRollingFile | None:
        """`GET /v2/prices/rolling`. Pro and Enterprise: every item's 7 to 90-day ask medians
        and 7 to 365-day sale medians per market, downloaded and decompressed.
        A matching `if_none_match` ETag returns None."""
        return await self._call(
            "GET",
            "/prices/rolling",
            query={"game": game},
            if_none_match=if_none_match,
            options=options,
            read_file=read_prices_rolling_file,
        )

    async def out_of_stock(
        self,
        *,
        game: Game,
        limit: int | None = None,
        offset: int | None = None,
        options: RequestOptions | None = None,
    ) -> OutOfStockResponse:
        """`GET /v2/prices/out-of-stock`. Every paid plan: the items with no live ask on any
        market, with their live bids and their last known ask and sale. Rebuilt about every
        10 minutes."""
        return await self._call(
            "GET",
            "/prices/out-of-stock",
            query={"game": game, "limit": limit, "offset": offset},
            options=options,
        )

    @overload
    async def daily(
        self, *, game: Game, date: str, if_none_match: None = None, options: RequestOptions | None = None
    ) -> PricesDailyFile: ...
    @overload
    async def daily(
        self, *, game: Game, date: str, if_none_match: str, options: RequestOptions | None = None
    ) -> PricesDailyFile | None: ...
    async def daily(
        self, *, game: Game, date: str, if_none_match: str | None = None, options: RequestOptions | None = None
    ) -> PricesDailyFile | None:
        """`GET /v2/prices/daily`. Pro and Enterprise: every item's lowest and closing ask and
        highest and closing bid on every market for one closed UTC day (`YYYY-MM-DD`),
        downloaded and decompressed. A matching `if_none_match` ETag returns None."""
        return await self._call(
            "GET",
            "/prices/daily",
            query={"game": game, "date": date},
            if_none_match=if_none_match,
            options=options,
            read_file=read_prices_daily_file,
        )

    @overload
    async def daily_days(
        self,
        *,
        game: Game,
        from_: str | None = None,
        to: str | None = None,
        if_none_match: None = None,
        options: RequestOptions | None = None,
    ) -> PricesDailyDaysResponse: ...
    @overload
    async def daily_days(
        self,
        *,
        game: Game,
        from_: str | None = None,
        to: str | None = None,
        if_none_match: str,
        options: RequestOptions | None = None,
    ) -> PricesDailyDaysResponse | None: ...
    async def daily_days(
        self,
        *,
        game: Game,
        from_: str | None = None,
        to: str | None = None,
        if_none_match: str | None = None,
        options: RequestOptions | None = None,
    ) -> PricesDailyDaysResponse | None:
        """`GET /v2/prices/daily/days`. Pro and Enterprise: the days `daily` serves, oldest
        first, with each file's version and market coverage. `from_` and `to` bound the
        range (`YYYY-MM-DD`). A matching `if_none_match` ETag returns None."""
        return await self._call(
            "GET",
            "/prices/daily/days",
            query={"game": game, "from": from_, "to": to},
            if_none_match=if_none_match,
            options=options,
        )

    async def changes(
        self,
        *,
        game: Game,
        since: str,
        markets: Sequence[str] | None = None,
        items: Sequence[str] | None = None,
        sides: Sequence[LatestPricesFeedSide] | None = None,
        best: bool | None = None,
        options: RequestOptions | None = None,
    ) -> LatestPricesChangesResponse:
        """`GET /v2/prices/latest/changes`: up to 20 links after `since`. A cursor that can
        no longer be resumed raises `APIError` with status 410 and code `FEED_RESET`;
        take a new snapshot then."""
        return await self._call(
            "GET",
            "/prices/latest/changes",
            query=_feed_query(game, since, markets, items, sides, best),
            options=options,
        )

    async def stream(
        self,
        *,
        game: Game,
        since: str,
        markets: Sequence[str] | None = None,
        items: Sequence[str] | None = None,
        sides: Sequence[LatestPricesFeedSide] | None = None,
        best: bool | None = None,
    ) -> Any:
        """Opens the WebSocket at `/v2/prices/stream` and returns the connection. It sends one
        `hello`, then a `link` message per published snapshot, or a `reset` before closing
        with code 4009. `mirror()` handles the protocol. Needs `skinpricer[stream]`."""
        request = self._request("GET", "/prices/stream", _feed_query(game, since, markets, items, sides, best))
        return await self._http.open_websocket(request)

    def mirror(
        self,
        *,
        game: Game,
        markets: Sequence[str] | None = None,
        items: Sequence[str] | None = None,
        sides: Sequence[LatestPricesFeedSide] | None = None,
        best: bool | None = None,
    ) -> AsyncLatestPricesMirror:
        """A local copy of the `latest_all()` snapshot that the change feed keeps current."""
        return AsyncLatestPricesMirror(self, game=game, markets=markets, items=items, sides=sides, best=best)


def _sales_query(
    game: Game,
    after: str | None,
    markets: Sequence[str] | None,
    lanes: Sequence[SalesStreamLane] | None,
    min_price_cents: int | None,
) -> dict[str, Any]:
    return {"game": game, "after": after, "markets": markets, "lanes": lanes, "minPriceCents": min_price_cents}


def _sales_message(data: str | bytes, game: Game) -> SalesStreamMessage:
    try:
        message: SalesStreamMessage = json.loads(data)
    except ValueError as error:
        raise ParseError("Invalid JSON on the sales stream.") from error
    if not isinstance(message, dict) or message.get("game") != game:
        raise ParseError("Expected a sales stream message for the requested game.")
    kind = message.get("type")
    if kind == "hello":
        for field in ("head", "after"):
            value = message.get(field)
            if field not in message or (value is not None and not isinstance(value, str)):
                raise ParseError(f"Expected the sales stream {field} cursor.")
    elif kind == "sales" or kind == "cursor":
        cursor = message.get("cursor")
        if not isinstance(cursor, str) or not cursor:
            raise ParseError("The sales stream message has no cursor.")
        if kind == "sales" and not isinstance(message.get("sales"), list):
            raise ParseError("Expected an array of sales.")
    elif kind != "reset":
        raise ParseError("Unknown sales stream message.")
    return message


async def _read_sales(
    connection: Any,
    game: Game,
    after: str | None,
    on_message: MessageHandler[SalesStreamMessage],
    stop: StopEvent | None,
) -> tuple[str | None, bool]:
    """Returns the resume cursor and whether the socket sent a message."""
    opened = False
    try:
        while stop is None or not stop.is_set():
            try:
                data = await receive(connection, stop)
            except WebSocketClosed as closed:
                if closed.code == CLOSE_KEY_NOT_ADMITTED:
                    raise PermissionDeniedError("The API key is no longer admitted to the sales stream.") from closed
                if closed.code == CLOSE_RESET:
                    after = None
                break
            if data is None:
                break
            message = _sales_message(data, game)
            opened = True
            reset = message["type"] == "reset"
            if message["type"] == "sales" or message["type"] == "cursor":
                after = message["cursor"]
            elif message["type"] == "hello" and after is None and message["after"] is None:
                # During replay the head can be ahead of sales we haven't processed.
                after = message["head"]
            await handle_message(on_message, message)
            if reset:
                return None, opened
        return after, opened
    finally:
        await close_websocket(connection)


class AsyncSalesResource(AsyncResource):
    """Live and archived sales."""

    _api_version = "v2"

    async def changes(
        self,
        *,
        game: Game,
        after: str | None = None,
        markets: Sequence[str] | None = None,
        lanes: Sequence[SalesStreamLane] | None = None,
        min_price_cents: int | None = None,
        limit: int | None = None,
        options: RequestOptions | None = None,
    ) -> SalesStreamChangesResponse:
        """One page of `GET /v2/sales/stream/changes` in receipt order.
        An expired cursor raises `APIError` with status 410 and code `SALES_STREAM_RESET`."""
        query = _sales_query(game, after, markets, lanes, min_price_cents)
        return await self._call("GET", "/sales/stream/changes", query={**query, "limit": limit}, options=options)

    async def poll(
        self,
        *,
        game: Game,
        after: str | None = None,
        markets: Sequence[str] | None = None,
        lanes: Sequence[SalesStreamLane] | None = None,
        min_price_cents: int | None = None,
        limit: int | None = None,
        options: RequestOptions | None = None,
    ) -> AsyncIterator[SalesStreamChangesResponse]:
        """Yields pages of `changes()` through the first complete page, including empty pages."""
        while True:
            page = await self.changes(
                game=game,
                after=after,
                markets=markets,
                lanes=lanes,
                min_price_cents=min_price_cents,
                limit=limit,
                options=options,
            )
            cursor, complete = page.get("cursor"), page["complete"]
            if not isinstance(cursor, str) or not cursor or (not complete and cursor == after):
                raise ParseError("The sales page has no usable cursor.")
            yield page
            if complete:
                return
            after = cursor

    async def stream(
        self,
        *,
        game: Game,
        on_message: MessageHandler[SalesStreamMessage],
        after: str | None = None,
        markets: Sequence[str] | None = None,
        lanes: Sequence[SalesStreamLane] | None = None,
        min_price_cents: int | None = None,
        stop: StopEvent | None = None,
    ) -> None:
        """Follows `/v2/sales/stream` until `stop` is set. Needs `skinpricer[stream]` and Pro or Enterprise.
        Calls `on_message` for each hello, sales, cursor and reset message. Reconnects after the last
        processed cursor, or without one after a reset. An exception in the handler ends the stream."""
        failures = 0
        while stop is None or not stop.is_set():
            query = _sales_query(game, after, markets, lanes, min_price_cents)
            request = self._request("GET", "/sales/stream", query)
            try:
                connection = await self._http.open_websocket(request)
            except SkinpricerError:
                raise
            except Exception:
                opened = False
            else:
                after, opened = await _read_sales(connection, game, after, on_message, stop)
            if stop is not None and stop.is_set():
                return
            failures = 0 if opened else failures + 1
            if failures >= MAX_FAILED_OPENS:
                raise NetworkError(f"The sales stream could not be opened {failures} times in a row.")
            await sleep(reconnect_delay(failures), stop)

    @overload
    async def daily(
        self, *, game: Game, date: str, if_none_match: None = None, options: RequestOptions | None = None
    ) -> SalesDailyFile: ...
    @overload
    async def daily(
        self, *, game: Game, date: str, if_none_match: str, options: RequestOptions | None = None
    ) -> SalesDailyFile | None: ...
    async def daily(
        self, *, game: Game, date: str, if_none_match: str | None = None, options: RequestOptions | None = None
    ) -> SalesDailyFile | None:
        """`GET /v2/sales/daily`. Pro and Enterprise: every item's observed sales for one
        closed UTC day (`YYYY-MM-DD`), downloaded and decompressed.
        A matching `if_none_match` ETag returns None."""
        return await self._call(
            "GET",
            "/sales/daily",
            query={"game": game, "date": date},
            if_none_match=if_none_match,
            options=options,
            read_file=read_sales_daily_file,
        )

    async def coverage(
        self,
        *,
        game: Game | None = None,
        id: str | None = None,
        slug: str | None = None,
        market_hash_name: str | None = None,
        markets: Sequence[str] | None = None,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        received_through: TimeValue | None = None,
        options: RequestOptions | None = None,
    ) -> SalesCoverageResponse:
        """`GET /v2/sales/coverage`. Pro and Enterprise: what the sale archive holds for
        one item on each market, by source lane. Name exactly one of `id`, `slug` or
        `market_hash_name`."""
        return await self._call(
            "GET",
            "/sales/coverage",
            query={
                "game": game,
                "id": id,
                "slug": slug,
                "marketHashName": market_hash_name,
                "markets": markets,
                "from": from_,
                "to": to,
                "receivedThrough": received_through,
            },
            options=options,
        )

    async def crafts(
        self,
        *,
        sticker: str | None = None,
        craft_tag: ListingStickerCraftTag | None = None,
        slots: int | None = None,
        weapon: str | None = None,
        market_hash_name: str | None = None,
        markets: Sequence[CraftSaleVenue] | None = None,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        limit: int | None = None,
        cursor: str | None = None,
        options: RequestOptions | None = None,
    ) -> CraftSalesResponse:
        """`GET /v2/sales/crafts`. Pro and Enterprise: archived CS2 sales on CSFloat and
        DMarket that carry a sticker or craft tag, across items, newest first. Name
        `sticker`, `craft_tag` or both; `slots` needs `sticker`."""
        return await self._call(
            "GET",
            "/sales/crafts",
            query={
                "sticker": sticker,
                "craftTag": craft_tag,
                "slots": slots,
                "weapon": weapon,
                "marketHashName": market_hash_name,
                "markets": markets,
                "from": from_,
                "to": to,
                "limit": limit,
                "cursor": cursor,
            },
            options=options,
        )

    async def crafts_each(
        self,
        *,
        sticker: str | None = None,
        craft_tag: ListingStickerCraftTag | None = None,
        slots: int | None = None,
        weapon: str | None = None,
        market_hash_name: str | None = None,
        markets: Sequence[CraftSaleVenue] | None = None,
        from_: TimeValue | None = None,
        to: TimeValue | None = None,
        limit: int | None = None,
        cursor: str | None = None,
        options: RequestOptions | None = None,
    ) -> AsyncIterator[CraftSale]:
        """Every sale of `crafts()`, following `nextCursor`."""
        while True:
            result = await self.crafts(
                sticker=sticker,
                craft_tag=craft_tag,
                slots=slots,
                weapon=weapon,
                market_hash_name=market_hash_name,
                markets=markets,
                from_=from_,
                to=to,
                limit=limit,
                cursor=cursor,
                options=options,
            )
            for sale in result["sales"]:
                yield sale
            next_cursor = result["nextCursor"]
            if next_cursor is None or next_cursor == cursor:
                return
            cursor = next_cursor


__all__ = [
    "AsyncAggregationsResource",
    "AsyncArbitrageResource",
    "AsyncAttributePricesResource",
    "AsyncBuff163Resource",
    "AsyncFloatPremiumResource",
    "AsyncGameHistoryResource",
    "AsyncGameNbboResource",
    "AsyncGamePricingResource",
    "AsyncHistoryResource",
    "AsyncItemLiquidityResource",
    "AsyncItemSearchResource",
    "AsyncItemsResource",
    "AsyncLiquidityResource",
    "AsyncMarketAnalyticsResource",
    "AsyncMarketsResource",
    "AsyncNbboResource",
    "AsyncPricesResource",
    "AsyncPricingResource",
    "AsyncRecommendationsResource",
    "AsyncResource",
    "AsyncSalesResource",
    "AsyncSchemaResource",
    "AsyncStatusResource",
]


class AsyncScreenerResource(AsyncResource):
    """CS2 and Rust item screener."""

    _api_version = "v2"

    async def list(
        self,
        *,
        game: Game,
        min_ask_cents: float | None = None,
        max_ask_cents: float | None = None,
        min_sale_median_7d_vs_30d: float | None = None,
        max_sale_median_7d_vs_30d: float | None = None,
        min_sale_median_30d_vs_90d: float | None = None,
        max_sale_median_30d_vs_90d: float | None = None,
        min_sales_30d: float | None = None,
        max_sales_30d: float | None = None,
        min_sell_hours: float | None = None,
        max_sell_hours: float | None = None,
        min_sold_within_24h: float | None = None,
        max_sold_within_24h: float | None = None,
        min_listing_change_30d: float | None = None,
        max_listing_change_30d: float | None = None,
        min_days_of_supply: float | None = None,
        max_days_of_supply: float | None = None,
        min_volatility: float | None = None,
        max_volatility: float | None = None,
        min_drawdown: float | None = None,
        max_drawdown: float | None = None,
        min_rent_share: float | None = None,
        max_rent_share: float | None = None,
        move_class: ScreenerMoveClass | Literal["unconfirmed", "none"] | None = None,
        move_window: Literal[1, 7] | None = None,
        item_type: ScreenerItemType | None = None,
        weapon_name: str | None = None,
        rarity: str | None = None,
        exterior: ScreenerExterior | None = None,
        is_stat_trak: bool | None = None,
        sort: ScreenerSort | None = None,
        order: Literal["asc", "desc"] | None = None,
        limit: int | None = None,
        cursor: str | None = None,
        options: RequestOptions | None = None,
    ) -> ScreenerResponse:
        """`GET /v2/screener`. Pro and Enterprise: one row per CS2 or Rust item with a cash
        ask, rebuilt hourly, filtered and ranked by its sales, sell speed, price moves,
        supply, risk and rent. Rust rows have sales, supply and risk only. Each `min_*`
        and `max_*` bound is inclusive; the volatility and drawdown bounds, and the risk
        sorts, need feature `item_risk`."""
        return await self._call(
            "GET",
            "/screener",
            query={
                "game": game,
                "minAskCents": min_ask_cents,
                "maxAskCents": max_ask_cents,
                "minSaleMedian7dVs30d": min_sale_median_7d_vs_30d,
                "maxSaleMedian7dVs30d": max_sale_median_7d_vs_30d,
                "minSaleMedian30dVs90d": min_sale_median_30d_vs_90d,
                "maxSaleMedian30dVs90d": max_sale_median_30d_vs_90d,
                "minSales30d": min_sales_30d,
                "maxSales30d": max_sales_30d,
                "minSellHours": min_sell_hours,
                "maxSellHours": max_sell_hours,
                "minSoldWithin24h": min_sold_within_24h,
                "maxSoldWithin24h": max_sold_within_24h,
                "minListingChange30d": min_listing_change_30d,
                "maxListingChange30d": max_listing_change_30d,
                "minDaysOfSupply": min_days_of_supply,
                "maxDaysOfSupply": max_days_of_supply,
                "minVolatility": min_volatility,
                "maxVolatility": max_volatility,
                "minDrawdown": min_drawdown,
                "maxDrawdown": max_drawdown,
                "minRentShare": min_rent_share,
                "maxRentShare": max_rent_share,
                "moveClass": move_class,
                "moveWindow": move_window,
                "itemType": item_type,
                "weaponName": weapon_name,
                "rarity": rarity,
                "exterior": exterior,
                "isStatTrak": is_stat_trak,
                "sort": sort,
                "order": order,
                "limit": limit,
                "cursor": cursor,
            },
            options=options,
        )

    async def list_each(
        self,
        *,
        game: Game,
        min_ask_cents: float | None = None,
        max_ask_cents: float | None = None,
        min_sale_median_7d_vs_30d: float | None = None,
        max_sale_median_7d_vs_30d: float | None = None,
        min_sale_median_30d_vs_90d: float | None = None,
        max_sale_median_30d_vs_90d: float | None = None,
        min_sales_30d: float | None = None,
        max_sales_30d: float | None = None,
        min_sell_hours: float | None = None,
        max_sell_hours: float | None = None,
        min_sold_within_24h: float | None = None,
        max_sold_within_24h: float | None = None,
        min_listing_change_30d: float | None = None,
        max_listing_change_30d: float | None = None,
        min_days_of_supply: float | None = None,
        max_days_of_supply: float | None = None,
        min_volatility: float | None = None,
        max_volatility: float | None = None,
        min_drawdown: float | None = None,
        max_drawdown: float | None = None,
        min_rent_share: float | None = None,
        max_rent_share: float | None = None,
        move_class: ScreenerMoveClass | Literal["unconfirmed", "none"] | None = None,
        move_window: Literal[1, 7] | None = None,
        item_type: ScreenerItemType | None = None,
        weapon_name: str | None = None,
        rarity: str | None = None,
        exterior: ScreenerExterior | None = None,
        is_stat_trak: bool | None = None,
        sort: ScreenerSort | None = None,
        order: Literal["asc", "desc"] | None = None,
        limit: int | None = None,
        cursor: str | None = None,
        options: RequestOptions | None = None,
    ) -> AsyncIterator[ScreenerRow]:
        """Every row of `list()`, following `nextCursor`."""
        while True:
            result = await self.list(
                game=game,
                min_ask_cents=min_ask_cents,
                max_ask_cents=max_ask_cents,
                min_sale_median_7d_vs_30d=min_sale_median_7d_vs_30d,
                max_sale_median_7d_vs_30d=max_sale_median_7d_vs_30d,
                min_sale_median_30d_vs_90d=min_sale_median_30d_vs_90d,
                max_sale_median_30d_vs_90d=max_sale_median_30d_vs_90d,
                min_sales_30d=min_sales_30d,
                max_sales_30d=max_sales_30d,
                min_sell_hours=min_sell_hours,
                max_sell_hours=max_sell_hours,
                min_sold_within_24h=min_sold_within_24h,
                max_sold_within_24h=max_sold_within_24h,
                min_listing_change_30d=min_listing_change_30d,
                max_listing_change_30d=max_listing_change_30d,
                min_days_of_supply=min_days_of_supply,
                max_days_of_supply=max_days_of_supply,
                min_volatility=min_volatility,
                max_volatility=max_volatility,
                min_drawdown=min_drawdown,
                max_drawdown=max_drawdown,
                min_rent_share=min_rent_share,
                max_rent_share=max_rent_share,
                move_class=move_class,
                move_window=move_window,
                item_type=item_type,
                weapon_name=weapon_name,
                rarity=rarity,
                exterior=exterior,
                is_stat_trak=is_stat_trak,
                sort=sort,
                order=order,
                limit=limit,
                cursor=cursor,
                options=options,
            )
            for row in result["items"]:
                yield row
            next_cursor = result["nextCursor"]
            if next_cursor is None or next_cursor == cursor:
                return
            cursor = next_cursor


class AsyncStickersResource(AsyncResource):
    """CS2 stickers. Needs no key."""

    _api_version = "v2"

    async def applied(self, sticker: str, *, options: RequestOptions | None = None) -> AppliedStickerResponse:
        """`GET /v2/public/applied-stickers`. Copies seen with one CS2 sticker applied, souvenir
        items apart, next to the loose sticker's cash listings. `sticker` is a market hash name,
        with or without the `Sticker | ` prefix."""
        return await self._call(
            "GET", "/public/applied-stickers", query={"sticker": sticker}, authenticated=False, options=options
        )

    async def scrape(self, *, options: RequestOptions | None = None) -> StickerScrapeResponse:
        """`GET /v2/public/sticker-scrape`. What a scraped CS2 sticker keeps of its value, by
        scrape band and the loose sticker's price band, fitted from sales of skins with stickers."""
        return await self._call("GET", "/public/sticker-scrape", authenticated=False, options=options)


class AsyncExecutionResource(AsyncResource):
    """Execution quality of your own fills."""

    _api_version = "v2"

    async def check(
        self, *, game: Game, fills: Sequence[ExecutionFill], options: RequestOptions | None = None
    ) -> ExecutionCheckResponse:
        """`POST /v2/execution-check`. Pro and Enterprise: scores 1 to 2,000 fills against the
        best cash ask or bid and the sale median around each one. A fill that cannot be scored
        gets `unscoredReason` and the others are still scored. Costs 15 rate-limit units per
        started 100 fills."""
        return await self._call(
            "POST", "/execution-check", query={"game": game}, body={"fills": list(fills)}, options=options
        )


class AsyncUnboxingResource(AsyncResource):
    """CS2 container unboxing EV, with the odds and value of the rare pulls. `id` is a
    container id, canonical item id or catalog slug."""

    async def valuation(
        self, id: str, *, key_cost_cents: int | None = None, options: RequestOptions | None = None
    ) -> UnboxingValuation:
        """`GET /v1/containers/{id}/unboxing-ev`."""
        return await self._container(id, "unboxing-ev", {"keyCostCents": key_cost_cents}, options)

    async def nav(
        self, id: str, *, key_cost_cents: int | None = None, options: RequestOptions | None = None
    ) -> UnboxingValuation:
        """`GET /v1/containers/{id}/nav`. The same response as `valuation()`."""
        return await self._container(id, "nav", {"keyCostCents": key_cost_cents}, options)

    async def simulate(
        self,
        id: str,
        *,
        key_cost_cents: int | None = None,
        n: int | None = None,
        seed: int | None = None,
        options: RequestOptions | None = None,
    ) -> UnboxingSimulationResponse:
        """`GET /v1/containers/{id}/simulate`. `n` independent single openings."""
        return await self._container(id, "simulate", {"keyCostCents": key_cost_cents, "n": n, "seed": seed}, options)

    async def index(self, *, options: RequestOptions | None = None) -> UnboxingIndexSnapshot:
        """`GET /v1/index/unboxing-ev`."""
        return await self._call("GET", "/index/unboxing-ev", options=options)

    async def rare_pulls(
        self,
        *,
        min_value_cents: int | None = None,
        sort: UnboxingRarePullSort | None = None,
        options: RequestOptions | None = None,
    ) -> UnboxingRarePullRanking:
        """`GET /v1/index/unboxing-rare-pulls`. Containers ranked by their rare pulls."""
        return await self._call(
            "GET",
            "/index/unboxing-rare-pulls",
            query={"minValueCents": min_value_cents, "sort": sort},
            options=options,
        )

    async def summary(self, id: str, *, options: RequestOptions | None = None) -> UnboxingSummary:
        """`GET /v1/public/containers/{id}/unboxing-summary`. Needs no key."""
        return await self._call(
            "GET",
            f"/public/containers/{encode_path_segment(id)}/unboxing-summary",
            authenticated=False,
            options=options,
        )

    async def _container(self, id: str, route: str, query: Mapping[str, Any], options: RequestOptions | None) -> Any:
        return await self._call("GET", f"/containers/{encode_path_segment(id)}/{route}", query=query, options=options)


class AsyncAuctionsResource(AsyncResource):
    """CS2 auctions on CSFloat."""

    _api_version = "v2"

    async def ending(
        self,
        *,
        hours: int | None = None,
        item: str | None = None,
        min_price_cents: int | None = None,
        max_price_cents: int | None = None,
        phase: DopplerPhase | None = None,
        pattern_class: str | None = None,
        max_float_rank: int | None = None,
        craft_tag: ListingStickerCraftTag | None = None,
        limit: int | None = None,
        options: RequestOptions | None = None,
    ) -> AuctionsEndingResponse:
        """`GET /v2/auctions/ending`. Live CSFloat auctions ending within `hours` (at most 24),
        soonest first, each with an estimate of what the copy should fetch."""
        return await self._call(
            "GET",
            "/auctions/ending",
            query={
                "hours": hours,
                "item": item,
                "minPriceCents": min_price_cents,
                "maxPriceCents": max_price_cents,
                "phase": phase,
                "patternClass": pattern_class,
                "maxFloatRank": max_float_rank,
                "craftTag": craft_tag,
                "limit": limit,
            },
            options=options,
        )

    async def results(self, item: str, *, options: RequestOptions | None = None) -> AuctionResultsResponse:
        """`GET /v2/auctions/results`. One item's CSFloat auction sales over the last 60 closed
        days, each against the item's CSFloat buy-now median over the 7 days before the sale.
        `item` is an exact market hash name, without a Doppler phase."""
        return await self._call("GET", "/auctions/results", query={"item": item}, options=options)
