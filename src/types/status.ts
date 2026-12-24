import type { Game } from "./games";
import type { IsoDateString } from "./shared";

export type MarketHealthStatus = "healthy" | "degraded" | "stale";

export interface MarketFreshness {
  market: string;
  game: Game;
  delaySeconds: number;
  lastUpdate: IsoDateString;
  status: MarketHealthStatus;
}

/** A market the game should have that sent no data in the last 30 days. */
export interface MarketWithoutData {
  market: string;
  game: Game;
}

/** `GET /v1/status/freshness`. */
export interface FreshnessResponse {
  /** CS2 entries first, then Rust, each ordered by `delaySeconds` ascending. */
  markets: MarketFreshness[];
  marketsWithoutData: MarketWithoutData[];
  /** Counts each entry of `marketsWithoutData` as stale. */
  overallStatus: MarketHealthStatus;
  checkedAt: IsoDateString;
}

export interface MarketLatency {
  market: string;
  avgLatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  fetchCount: number;
  errorRate: number;
  sloBreachRate: number;
}

/** `GET /v1/status/market-latency`. */
export interface MarketLatencyResponse {
  markets: MarketLatency[];
  windowHours: number;
  measuredAt: IsoDateString;
}
