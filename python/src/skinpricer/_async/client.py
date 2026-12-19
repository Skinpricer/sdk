from __future__ import annotations

from collections.abc import Mapping
from types import TracebackType

import httpx

from .._core import (
    DEFAULT_TIMEOUT,
    AuthScheme,
    RetryConfig,
    WebSocketFactory,
    resolve_config,
)
from .._errors import ConfigurationError
from ..types import Game
from ._http import AsyncHttpClient
from .resources import (
    AsyncAggregationsResource,
    AsyncArbitrageResource,
    AsyncAttributePricesResource,
    AsyncAuctionsResource,
    AsyncBuff163Resource,
    AsyncCatalogResource,
    AsyncExecutionResource,
    AsyncFloatPremiumResource,
    AsyncGameHistoryResource,
    AsyncGameNbboResource,
    AsyncGamePricingResource,
    AsyncHistoryResource,
    AsyncInventoryResource,
    AsyncItemLiquidityResource,
    AsyncItemSearchResource,
    AsyncItemsResource,
    AsyncLiquidityResource,
    AsyncMarketAnalyticsResource,
    AsyncMarketsResource,
    AsyncNbboResource,
    AsyncPricesResource,
    AsyncPricingResource,
    AsyncRecommendationsResource,
    AsyncSalesResource,
    AsyncSchemaResource,
    AsyncScreenerResource,
    AsyncStatusResource,
    AsyncStickersResource,
    AsyncUnboxingResource,
)


class AsyncGameClient:
    """The v2 resources of one game. Construct it with `client.for_game(game)`."""

    def __init__(self, http: AsyncHttpClient, game: Game) -> None:
        if game not in ("cs2", "rust"):
            raise ConfigurationError('The game must be "cs2" or "rust".')
        self.game = game
        self.pricing = AsyncGamePricingResource(http, game)
        self.history = AsyncGameHistoryResource(http, game)
        self.items = AsyncItemSearchResource(http, game)
        self.nbbo = AsyncGameNbboResource(http, game)
        self.liquidity = AsyncItemLiquidityResource(http, game)
        self.schema = AsyncSchemaResource(http, game)
        self.markets = AsyncMarketsResource(http, game)


class AsyncSkinpricerClient:
    """Client for the Skinpricer pricing API.

    `timeout` is in seconds (None or 0 disables it). `retry` takes a `RetryConfig`, or
    False to turn retries off. Pass `http_client` to reuse your own configured
    `httpx` client; the client then leaves closing it to you.
    """

    def __init__(
        self,
        api_key: str,
        *,
        base_url: str | None = None,
        public_base_url: str | None = None,
        timeout: float | None = DEFAULT_TIMEOUT,
        retry: RetryConfig | bool = True,
        headers: Mapping[str, str] | None = None,
        auth_scheme: AuthScheme = "Bearer",
        user_agent: str | None = None,
        auto_throttle: bool = False,
        http_client: httpx.AsyncClient | None = None,
        websocket_factory: WebSocketFactory | None = None,
    ) -> None:
        config = resolve_config(
            api_key=api_key,
            base_url=base_url,
            public_base_url=public_base_url,
            timeout=timeout,
            retry=retry,
            headers=headers,
            auth_scheme=auth_scheme,
            user_agent=user_agent,
            auto_throttle=auto_throttle,
            websocket_factory=websocket_factory,
        )
        self._http = AsyncHttpClient(config, http_client)
        self.pricing = AsyncPricingResource(self._http)
        self.history = AsyncHistoryResource(self._http)
        self.nbbo = AsyncNbboResource(self._http)
        self.aggregations = AsyncAggregationsResource(self._http)
        self.items = AsyncItemsResource(self._http)
        self.status = AsyncStatusResource(self._http)
        self.arbitrage = AsyncArbitrageResource(self._http)
        self.recommendations = AsyncRecommendationsResource(self._http)
        self.market_analytics = AsyncMarketAnalyticsResource(self._http)
        self.attribute_prices = AsyncAttributePricesResource(self._http)
        self.buff163 = AsyncBuff163Resource(self._http)
        self.float_premium = AsyncFloatPremiumResource(self._http)
        self.inventory = AsyncInventoryResource(self._http)
        self.liquidity = AsyncLiquidityResource(self._http)
        self.markets = AsyncMarketsResource(self._http)
        self.schema = AsyncSchemaResource(self._http)
        self.prices = AsyncPricesResource(self._http)
        self.sales = AsyncSalesResource(self._http)
        self.catalog = AsyncCatalogResource(self._http)
        self.screener = AsyncScreenerResource(self._http)
        self.stickers = AsyncStickersResource(self._http)
        self.execution = AsyncExecutionResource(self._http)
        self.unboxing = AsyncUnboxingResource(self._http)
        self.auctions = AsyncAuctionsResource(self._http)

    def for_game(self, game: Game) -> AsyncGameClient:
        """The v2 endpoints of `"cs2"` or `"rust"`."""
        return AsyncGameClient(self._http, game)

    async def aclose(self) -> None:
        await self._http.aclose()

    async def __aenter__(self) -> AsyncSkinpricerClient:
        return self

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        traceback: TracebackType | None,
    ) -> None:
        await self.aclose()
