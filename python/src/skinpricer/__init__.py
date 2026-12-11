"""Typed Python client for the Skinpricer pricing API."""

from ._async.client import AsyncGameClient, AsyncSkinpricerClient
from ._async.mirror import AsyncLatestPricesMirror, LatestPricesSyncResult
from ._core import (
    DEFAULT_BASE_URL,
    DEFAULT_PUBLIC_BASE_URL,
    DEFAULT_RETRY,
    DEFAULT_TIMEOUT,
    RateLimitInfo,
    RateLimitWindow,
    RequestOptions,
    ResponseMeta,
    RetryConfig,
    get_meta,
)
from ._errors import (
    APIError,
    AuthenticationError,
    ConfigurationError,
    FeatureNotAvailableError,
    NetworkError,
    NotFoundError,
    ParseError,
    PermissionDeniedError,
    RateLimitError,
    RequestTimeoutError,
    ServerError,
    SkinpricerError,
    ValidationError,
)
from ._sync.client import GameClient, SkinpricerClient
from ._sync.mirror import LatestPricesMirror
from ._version import VERSION
from .types import (
    ATTRIBUTE_MARKETS,
    KNOWN_MARKETS,
    LIQUIDITY_BADGES,
    LIQUIDITY_CONFIDENCE,
    LIQUIDITY_LABELS,
    SUPPORTED_LIQUIDITY_MARKETS,
    SUPPORTED_RUST_LIQUIDITY_MARKETS,
)

__version__ = VERSION

__all__ = [
    "ATTRIBUTE_MARKETS",
    "DEFAULT_BASE_URL",
    "DEFAULT_PUBLIC_BASE_URL",
    "DEFAULT_RETRY",
    "DEFAULT_TIMEOUT",
    "KNOWN_MARKETS",
    "LIQUIDITY_BADGES",
    "LIQUIDITY_CONFIDENCE",
    "LIQUIDITY_LABELS",
    "SUPPORTED_LIQUIDITY_MARKETS",
    "SUPPORTED_RUST_LIQUIDITY_MARKETS",
    "VERSION",
    "APIError",
    "AsyncGameClient",
    "AsyncLatestPricesMirror",
    "AsyncSkinpricerClient",
    "AuthenticationError",
    "ConfigurationError",
    "FeatureNotAvailableError",
    "GameClient",
    "LatestPricesMirror",
    "LatestPricesSyncResult",
    "NetworkError",
    "NotFoundError",
    "ParseError",
    "PermissionDeniedError",
    "RateLimitError",
    "RateLimitInfo",
    "RateLimitWindow",
    "RequestOptions",
    "RequestTimeoutError",
    "ResponseMeta",
    "RetryConfig",
    "ServerError",
    "SkinpricerClient",
    "SkinpricerError",
    "ValidationError",
    "__version__",
    "get_meta",
]
