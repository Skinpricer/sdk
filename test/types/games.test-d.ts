import { expectTypeOf } from "vitest";
import {
  SkinpricerClient,
  type AppliedLooseSupply,
  type AppliedStickerResponse,
  type ListingStickerSlotValue,
  type ListingStickerValue,
  type StickerScrapeCell,
  type StickerScrapeResponse,
  type MajorApplied,
  type UnboxingRarePullRanking,
  type UnboxingSummary,
  type UnboxingTopRarePull,
  type UnboxingValuation,
  type UnboxingRarePull,
  type AuctionEstimate,
  type AuctionKind,
  type AuctionResultsResponse,
  type AuctionsEndingResponse,
  type CatalogItemResponse,
  type CraftSalesResponse,
  type PatternClass,
  type PricingTierListing,
  type SalesCoverageResponse,
  type SalesPatternCount,
  type HistoryCorrection,
  type CurrentPriceResponse,
  type HistoryFx,
  type NbboResponse,
  type PriceFx,
  type PriceLevel,
  type MarketSeries,
  type PriceHistoryByMarketResponse,
  type PriceHistoryPoint,
  type SaleHistoryObservation,
  type PriceHistoryBatchResponse,
  type PriceHistoryResponse,
  type LiquidityBadge,
  type LiquidityBulkManifest,
  type LiquidityBulkResponse,
  type LatestPriceAskPoint,
  type LatestPriceBidPoint,
  type LatestPricesResponse,
  type PricesDailyDaysResponse,
  type PricesDailyFile,
  type PricesRollingFile,
  type PricesRollingRow,
  type RollingWindow,
  type SalesDailyFile,
  type SalesDailyRow,
  type SalesStreamChangesResponse,
  type SalesStreamMessage,
  type SalesStreamSale,
  type SchemaSnapshotResponse,
  type ScreenerResponse,
  type ScreenerMissing,
  type ScreenerRisk,
  type ScreenerRow,
} from "../../src";
const client = new SkinpricerClient({ apiKey: "test-key" });
expectTypeOf<keyof SkinpricerClient>().toEqualTypeOf<
  | "pricing"
  | "history"
  | "nbbo"
  | "aggregations"
  | "items"
  | "status"
  | "arbitrage"
  | "recommendations"
  | "marketAnalytics"
  | "attributePrices"
  | "buff163"
  | "floatPremium"
  | "inventory"
  | "liquidity"
  | "markets"
  | "schema"
  | "prices"
  | "sales"
  | "catalog"
  | "screener"
  | "stickers"
  | "execution"
  | "unboxing"
  | "auctions"
  | "population"
  | "steamFx"
  | "forGame"
>();
const rust = client.forGame("rust");
expectTypeOf(rust.game).toEqualTypeOf<"rust">();
expectTypeOf(rust.liquidity.get)
  .parameter(1)
  .toMatchTypeOf<{ market?: "skinport" | "rusttm" } | undefined>();
expectTypeOf<PriceHistoryResponse["effectiveInterval"]>().toEqualTypeOf<
  "10m" | "1h" | "1d"
>();
expectTypeOf(rust.history.batch({ items: ["Tempered AK47"] })).toEqualTypeOf<
  Promise<PriceHistoryBatchResponse>
>();
expectTypeOf<
  PriceHistoryBatchResponse["items"][string]
>().toEqualTypeOf<PriceHistoryResponse>();
expectTypeOf(client.history).not.toHaveProperty("batch");
expectTypeOf<
  NonNullable<PriceHistoryResponse["steamWallet"]>["history"]
>().toEqualTypeOf<PriceHistoryResponse["history"]>();
expectTypeOf<
  NonNullable<PriceHistoryResponse["corrections"]>[number]
>().toEqualTypeOf<HistoryCorrection>();
expectTypeOf<PriceHistoryResponse["fx"]>().toEqualTypeOf<
  HistoryFx | undefined
>();
expectTypeOf<PriceHistoryResponse["priceKind"]>().toEqualTypeOf<
  "ask_statistic" | "bid_statistic" | "sale_statistic"
>();
expectTypeOf<PriceHistoryByMarketResponse["priceKind"]>().toEqualTypeOf<
  PriceHistoryResponse["priceKind"]
>();
expectTypeOf<MarketSeries["fxBasis"]>().toEqualTypeOf<
  "historical" | "native"
>();
expectTypeOf<PriceHistoryPoint["observations"]>().toEqualTypeOf<
  SaleHistoryObservation[] | undefined
>();
expectTypeOf<PriceHistoryPoint["originalCurrency"]>().toEqualTypeOf<
  string | null | undefined
>();
expectTypeOf<CurrentPriceResponse["fx"]>().toEqualTypeOf<PriceFx | undefined>();
expectTypeOf<NbboResponse["fx"]>().toEqualTypeOf<PriceFx | undefined>();
expectTypeOf<LatestPricesResponse["fx"]>().toEqualTypeOf<PriceFx | undefined>();
expectTypeOf<LatestPricesResponse["currency"]>().toEqualTypeOf<
  PriceFx["quote"]
>();
expectTypeOf<HistoryFx>().toMatchTypeOf<PriceFx>();
void rust.pricing.get("Tempered AK47", { currency: "EUR" });
void rust.nbbo.get({ marketHashName: "Tempered AK47", currency: "EUR" });
void client.prices.latestAll({ game: "rust", currency: "EUR" });
void client.prices.latestAll({ game: "cs2", include: "priceLevels" });
expectTypeOf<LatestPriceAskPoint>().toMatchTypeOf<PriceLevel>();
expectTypeOf<LatestPriceBidPoint>().toMatchTypeOf<PriceLevel>();
// @ts-expect-error The v1 current price route does not convert currencies.
void client.pricing.get("AK-47 | Redline (Field-Tested)", { currency: "EUR" });
void client.nbbo.get({
  marketHashName: "AK-47 | Redline (Field-Tested)",
  // @ts-expect-error The v1 NBBO route does not convert currencies.
  currency: "EUR",
});
// @ts-expect-error Only listed fiat currencies are served.
void rust.pricing.get("Tempered AK47", { currency: "BTC" });
void rust.history.get("Tempered AK47", { currency: "EUR" });
// @ts-expect-error The v1 history routes do not convert currencies.
void client.history.get("AK-47 | Redline (Field-Tested)", { currency: "EUR" });
void rust.history.byMarket("Tempered AK47", {
  // @ts-expect-error Per-market history rejects basis.
  basis: "cash_venue_windows_v1",
});
// @ts-expect-error A batch needs items.
void rust.history.batch({});
expectTypeOf<"INSUFFICIENT_DATA">().toMatchTypeOf<LiquidityBadge>();
expectTypeOf(client.schema.snapshot()).toEqualTypeOf<
  Promise<SchemaSnapshotResponse>
>();
expectTypeOf(client.schema.snapshot({ ifNoneMatch: '"1"' })).toEqualTypeOf<
  Promise<SchemaSnapshotResponse | null>
>();
expectTypeOf(client.liquidity.bulk()).toEqualTypeOf<
  Promise<LiquidityBulkResponse>
>();
expectTypeOf(client.liquidity.bulk({ ifNoneMatch: '"1"' })).toEqualTypeOf<
  Promise<LiquidityBulkResponse | null>
>();
expectTypeOf(client.liquidity.manifest()).toEqualTypeOf<
  Promise<LiquidityBulkManifest>
>();
expectTypeOf(client.liquidity.manifest({ ifNoneMatch: '"1"' })).toEqualTypeOf<
  Promise<LiquidityBulkManifest | null>
>();
expectTypeOf(client.prices.latestAll({ game: "rust" })).toEqualTypeOf<
  Promise<LatestPricesResponse>
>();
expectTypeOf(
  client.prices.latestAll({ game: "cs2", ifNoneMatch: 'W/"1"' }),
).toEqualTypeOf<Promise<LatestPricesResponse | null>>();
expectTypeOf<LatestPriceBidPoint["quoteSize"]>().toEqualTypeOf<number | null>();
expectTypeOf<LatestPriceBidPoint>().not.toHaveProperty("isSourceStale");
// @ts-expect-error The snapshot requires a game.
void client.prices.latestAll({});
// @ts-expect-error The snapshot accepts only CS2 and Rust.
void client.prices.latestAll({ game: "tf2" });
expectTypeOf(client.prices.rolling({ game: "cs2" })).toEqualTypeOf<
  Promise<PricesRollingFile>
>();
expectTypeOf(
  client.prices.rolling({ game: "rust", ifNoneMatch: '"1"' }),
).toEqualTypeOf<Promise<PricesRollingFile | null>>();
expectTypeOf<RollingWindow["median"]>().toEqualTypeOf<string | null>();
declare const rollingRow: PricesRollingRow;
if (rollingRow.kind === "ask") {
  // @ts-expect-error Ask rows have no 180-day window.
  void rollingRow.windows["180d"];
} else {
  expectTypeOf(rollingRow.windows["365d"]).toEqualTypeOf<RollingWindow>();
}
// @ts-expect-error The rolling file requires a game.
void client.prices.rolling({});
expectTypeOf(
  client.prices.daily({ game: "cs2", date: "2026-12-01" }),
).toEqualTypeOf<Promise<PricesDailyFile>>();
expectTypeOf(
  client.prices.daily({ game: "rust", date: "2026-12-01", ifNoneMatch: '"1"' }),
).toEqualTypeOf<Promise<PricesDailyFile | null>>();
// @ts-expect-error The daily file requires a date.
void client.prices.daily({ game: "cs2" });
expectTypeOf(client.prices.dailyDays({ game: "cs2" })).toEqualTypeOf<
  Promise<PricesDailyDaysResponse>
>();
expectTypeOf(
  client.prices.dailyDays({ game: "cs2", ifNoneMatch: '"1"' }),
).toEqualTypeOf<Promise<PricesDailyDaysResponse | null>>();
expectTypeOf(
  client.sales.changes({ game: "rust", lanes: ["feed", "history"], limit: 10 }),
).toEqualTypeOf<Promise<SalesStreamChangesResponse>>();
expectTypeOf(client.sales.poll({ game: "cs2" })).toEqualTypeOf<
  AsyncGenerator<SalesStreamChangesResponse>
>();
expectTypeOf(client.sales.stream).parameter(0).not.toHaveProperty("limit");
// @ts-expect-error A sales cursor belongs to one game.
void client.sales.poll({ after: "123-0" });
// @ts-expect-error Only feed and history are sales stream lanes.
void client.sales.changes({ game: "cs2", lanes: ["sales"] });
declare const message: SalesStreamMessage;
if (message.type === "sales") {
  expectTypeOf(message.sales).toEqualTypeOf<SalesStreamSale[]>();
} else if (message.type === "hello") {
  expectTypeOf(message.head).toEqualTypeOf<string | null>();
} else if (message.type === "cursor") {
  expectTypeOf(message.cursor).toBeString();
} else {
  expectTypeOf(message.reason).toEqualTypeOf<"cursor_expired">();
}
expectTypeOf(
  client.sales.daily({ game: "cs2", date: "2026-11-26" }),
).toEqualTypeOf<Promise<SalesDailyFile>>();
expectTypeOf(
  client.sales.daily({ game: "rust", date: "2026-11-26", ifNoneMatch: '"1"' }),
).toEqualTypeOf<Promise<SalesDailyFile | null>>();
expectTypeOf<SalesDailyRow["count"]>().toEqualTypeOf<number | null>();
// @ts-expect-error The daily file requires a date.
void client.sales.daily({ game: "cs2" });
expectTypeOf(
  client.sales.crafts({ sticker: "Katowice 2014", slots: 4 }),
).toEqualTypeOf<Promise<CraftSalesResponse>>();
void client.sales.crafts({ craftTag: "5x", weapon: "AK-47" });
// @ts-expect-error Crafts need a sticker or a craft tag.
void client.sales.crafts({ weapon: "AK-47" });
// @ts-expect-error slots needs a sticker.
void client.sales.crafts({ craftTag: "holo", slots: 4 });
expectTypeOf(
  client.catalog.getBySlug("ak-47-case-hardened-field-tested", {
    paintSeed: 661,
  }),
).toEqualTypeOf<Promise<CatalogItemResponse>>();
expectTypeOf(client.catalog.get("cm1")).toEqualTypeOf<
  Promise<CatalogItemResponse>
>();
expectTypeOf<CatalogItemResponse["data"]["patternClass"]>().toEqualTypeOf<
  PatternClass | null | undefined
>();
expectTypeOf<PricingTierListing["yellowTipPct"]>().toEqualTypeOf<
  number | null | undefined
>();
expectTypeOf(
  client.sales.coverage({ slug: "ak-47-redline-field-tested" }),
).toEqualTypeOf<Promise<SalesCoverageResponse>>();
expectTypeOf<SalesPatternCount["patternClass"]>().toEqualTypeOf<
  string | null
>();
expectTypeOf(
  client.screener.list({ game: "cs2", minSales30d: 20, isStatTrak: false }),
).toEqualTypeOf<Promise<ScreenerResponse>>();
expectTypeOf<ScreenerRow["risk"]>().toEqualTypeOf<ScreenerRisk | null>();
expectTypeOf(client.screener.list({ game: "rust" })).toEqualTypeOf<
  Promise<ScreenerResponse>
>();
expectTypeOf<"not_for_game">().toExtend<ScreenerMissing["reason"]>();
// @ts-expect-error moveWindow is 1 or 7 days.
void client.screener.list({ game: "cs2", moveWindow: 30 });
expectTypeOf(client.stickers.applied("Crown (Foil)")).toEqualTypeOf<
  Promise<AppliedStickerResponse>
>();
expectTypeOf<
  AppliedStickerResponse["looseSupply"]
>().toEqualTypeOf<AppliedLooseSupply | null>();
expectTypeOf<MajorApplied["souvenirCopies"]>().toEqualTypeOf<number>();
expectTypeOf(client.stickers.scrape()).toEqualTypeOf<
  Promise<StickerScrapeResponse>
>();
expectTypeOf<StickerScrapeCell["priceBelowCents"]>().toEqualTypeOf<
  number | null
>();
expectTypeOf<ListingStickerValue["scrapeAdjustedTotalCents"]>().toEqualTypeOf<
  number | undefined
>();
expectTypeOf<ListingStickerSlotValue["scrapeFactor"]>().toEqualTypeOf<
  number | null | undefined
>();
expectTypeOf(client.unboxing.valuation("kilowatt-case")).toEqualTypeOf<
  Promise<UnboxingValuation>
>();
expectTypeOf<UnboxingValuation["rarePulls"]>().toEqualTypeOf<
  UnboxingRarePull[] | null | undefined
>();
expectTypeOf(
  client.unboxing.rarePulls({ minValueCents: 10_000, sort: "share" }),
).toEqualTypeOf<Promise<UnboxingRarePullRanking>>();
// @ts-expect-error The ranking sorts by chance or share.
void client.unboxing.rarePulls({ sort: "value" });
expectTypeOf<UnboxingSummary["topRarePulls"]>().toEqualTypeOf<
  UnboxingTopRarePull[] | undefined
>();
expectTypeOf(
  client.auctions.ending({ phase: "Ruby", craftTag: "4x", hours: 6 }),
).toEqualTypeOf<Promise<AuctionsEndingResponse>>();
// @ts-expect-error A phase is one of the Doppler phases.
void client.auctions.ending({ phase: "Phase 5" });
expectTypeOf<
  AuctionsEndingResponse["auctions"][number]["estimate"]
>().toEqualTypeOf<AuctionEstimate | null>();
expectTypeOf(
  client.auctions.results("AK-47 | Case Hardened (Field-Tested)"),
).toEqualTypeOf<Promise<AuctionResultsResponse>>();
expectTypeOf<
  AuctionResultsResponse["kinds"][number]["kind"]
>().toEqualTypeOf<AuctionKind>();
// @ts-expect-error Rust has no catalog pattern measurements.
void rust.catalog;
// @ts-expect-error The snapshot is on the root client and takes the game as a parameter.
void rust.prices;
// @ts-expect-error Rust has no attribute price endpoint.
void rust.attributePrices;
// @ts-expect-error Game-scoped bulk liquidity is unavailable.
void rust.liquidity.bulk;
// @ts-expect-error Rust liquidity does not support CS2-only markets.
void rust.liquidity.get("Tempered AK47", { market: "csfloat" });

import type { MarketHealthRow } from "../../src";
expectTypeOf<"observed-empty">().toMatchTypeOf<
  MarketHealthRow["listingsCountBasis"]
>();
expectTypeOf<MarketHealthRow["healthBars"]>().toEqualTypeOf<
  readonly (number | null)[]
>();
expectTypeOf<MarketHealthRow["freshnessCoveragePct"]>().toEqualTypeOf<
  number | null
>();
