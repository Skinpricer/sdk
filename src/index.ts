// Client
export { GameClient } from "./game-client";
export { SchemaResource } from "./resources/schema";
export { SkinpricerClient } from "./client";
export {
  DEFAULT_BASE_URL,
  DEFAULT_PUBLIC_BASE_URL,
  DEFAULT_RETRY,
  DEFAULT_TIMEOUT_MS,
  resolveConfig,
} from "./config";
export type {
  AuthScheme,
  ClientConfig,
  ResolvedConfig,
  RetryConfig,
} from "./config";

// Observability hooks
export type {
  ClientHooks,
  DeprecationHookContext,
  RequestHookContext,
  ResponseHookContext,
  RetryHookContext,
} from "./hooks";

// Request/response metadata
export { getMeta, RESPONSE_META } from "./meta";
export type { ResponseMeta, WithMeta } from "./meta";
export type { RequestOptions } from "./http/http-client";
export type {
  WebSocketEventLike,
  WebSocketFactory,
  WebSocketLike,
} from "./http/types";
export type { RateLimitInfo, RateLimitWindow } from "./http/rate-limit";

// Errors
export {
  APIError,
  AuthenticationError,
  ConfigurationError,
  errorFromResponse,
  FeatureNotAvailableError,
  NetworkError,
  NotFoundError,
  ParseError,
  PermissionError,
  RateLimitError,
  ServerError,
  SkinpricerError,
  TimeoutError,
  ValidationError,
} from "./errors";
export type {
  ErrorResponseInput,
  RateLimitErrorOptions,
  SkinpricerErrorOptions,
  ValidationErrorOptions,
} from "./errors";

// Resource classes
export { BaseResource } from "./resources/resource";
export { AggregationsResource } from "./resources/aggregations";
export type { AggregationsBatchParams } from "./resources/aggregations";
export { ArbitrageResource } from "./resources/arbitrage";
export { AttributePricesResource } from "./resources/attribute-prices";
export { Buff163Resource } from "./resources/buff163";
export { CatalogResource } from "./resources/catalog";
export { ExecutionResource } from "./resources/execution";
export { FloatPremiumResource } from "./resources/float-premium";
export { HistoryResource } from "./resources/history";
export { InventoryResource } from "./resources/inventory";
export { ItemsResource } from "./resources/items";
export { LiquidityResource } from "./resources/liquidity";
export { MarketAnalyticsResource } from "./resources/market-analytics";
export { MarketsResource } from "./resources/markets";
export { NbboResource } from "./resources/nbbo";
export { PricesResource } from "./resources/prices";
export { LatestPricesMirror } from "./latest-prices-mirror";
export type {
  LatestPricesStreamOptions,
  LatestPricesSyncResult,
} from "./latest-prices-mirror";
export { PopulationResource } from "./resources/population";
export { PricingResource } from "./resources/pricing";
export { RecommendationsResource } from "./resources/recommendations";
export { SalesResource } from "./resources/sales";
export type { SalesStreamOptions } from "./sales-stream";
export { ScreenerResource } from "./resources/screener";
export { StatusResource } from "./resources/status";
export { SteamFxResource } from "./resources/steam-fx";
export { StickersResource } from "./resources/stickers";
export { UnboxingResource } from "./resources/unboxing";
export { AuctionsResource } from "./resources/auctions";

// Market id constants
export { ATTRIBUTE_MARKETS, KNOWN_MARKETS } from "./types/markets";

// Liquidity enums
export {
  LIQUIDITY_BADGES,
  LIQUIDITY_CONFIDENCE,
  LIQUIDITY_LABELS,
  SUPPORTED_LIQUIDITY_MARKETS,
  SUPPORTED_RUST_LIQUIDITY_MARKETS,
} from "./types/liquidity";

// Utilities
export { centsToUsd, formatUsd } from "./utils/money";
export type { FormatUsdOptions } from "./utils/money";
export { parseIsoDate } from "./utils/dates";
export { chunk, mapWithConcurrency } from "./utils/batch";

// Version
export { VERSION } from "./version";

// All request/response types
export type * from "./types";
