# Generated from skinpricer/_async/client.py by scripts/unasync.py. Do not edit.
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
from ._http import HttpClient
from .resources import (
    AggregationsResource,
    ArbitrageResource,
    AttributePricesResource,
    AuctionsResource,
    Buff163Resource,
    CatalogResource,
    ExecutionResource,
    FloatPremiumResource,
    GameHistoryResource,
    GameNbboResource,
    GamePricingResource,
    HistoryResource,
    InventoryResource,
    ItemLiquidityResource,
    ItemSearchResource,
    ItemsResource,
    LiquidityResource,
    MarketAnalyticsResource,
    MarketsResource,
    NbboResource,
    PricesResource,
    PricingResource,
    RecommendationsResource,
    SalesResource,
    SchemaResource,
    ScreenerResource,
    StatusResource,
    StickersResource,
    UnboxingResource,
)


class GameClient:
    """The v2 resources of one game. Construct it with `client.for_game(game)`."""

    def __init__(self, http: HttpClient, game: Game) -> None:
        if game not in ("cs2", "rust"):
            raise ConfigurationError('The game must be "cs2" or "rust".')
        self.game = game
        self.pricing = GamePricingResource(http, game)
        self.history = GameHistoryResource(http, game)
        self.items = ItemSearchResource(http, game)
        self.nbbo = GameNbboResource(http, game)
        self.liquidity = ItemLiquidityResource(http, game)
        self.schema = SchemaResource(http, game)
        self.markets = MarketsResource(http, game)


class SkinpricerClient:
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
        http_client: httpx.Client | None = None,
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
        self._http = HttpClient(config, http_client)
        self.pricing = PricingResource(self._http)
        self.history = HistoryResource(self._http)
        self.nbbo = NbboResource(self._http)
        self.aggregations = AggregationsResource(self._http)
        self.items = ItemsResource(self._http)
        self.status = StatusResource(self._http)
        self.arbitrage = ArbitrageResource(self._http)
        self.recommendations = RecommendationsResource(self._http)
        self.market_analytics = MarketAnalyticsResource(self._http)
        self.attribute_prices = AttributePricesResource(self._http)
        self.buff163 = Buff163Resource(self._http)
        self.float_premium = FloatPremiumResource(self._http)
        self.inventory = InventoryResource(self._http)
        self.liquidity = LiquidityResource(self._http)
        self.markets = MarketsResource(self._http)
        self.schema = SchemaResource(self._http)
        self.prices = PricesResource(self._http)
        self.sales = SalesResource(self._http)
        self.catalog = CatalogResource(self._http)
        self.screener = ScreenerResource(self._http)
        self.stickers = StickersResource(self._http)
        self.execution = ExecutionResource(self._http)
        self.unboxing = UnboxingResource(self._http)
        self.auctions = AuctionsResource(self._http)

    def for_game(self, game: Game) -> GameClient:
        """The v2 endpoints of `"cs2"` or `"rust"`."""
        return GameClient(self._http, game)

    def close(self) -> None:
        self._http.close()

    def __enter__(self) -> SkinpricerClient:
        return self

    def __exit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        traceback: TracebackType | None,
    ) -> None:
        self.close()
