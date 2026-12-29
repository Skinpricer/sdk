# Generated from src/types by scripts/generate-python-types.mjs. Do not edit.
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, TypeAlias

from typing_extensions import NotRequired, TypedDict


# An ISO-8601 timestamp string.
IsoDateString: TypeAlias = str


# A monetary value in integer USD cents.
Cents: TypeAlias = int


# Evidence for a source time: the payload's own timestamp, a `Last-Modified` header, or CDN cache age.
SourceTimeKind: TypeAlias = Literal["payload", "last_modified", "cdn_age", "none"]


# `ask` is a market's lowest sell price, `bid` its highest buy order.
QuotePriceKind: TypeAlias = Literal["ask", "bid"]


# What a seller receives when a bid fills: withdrawable cash, Steam Wallet funds, or credit at the venue's own rate.
ValueKind: TypeAlias = Literal["cash", "wallet", "bot_rate", "unknown"]


# What a buyer pays an ask with: money (or a balance topped up one for one), Steam Wallet funds, venue credit that cannot be cashed out, or `unknown` for a market that is not profiled.
PayWith: TypeAlias = Literal["cash", "wallet", "site_credit", "unknown"]


# How well an ask's `buyerCostCents` is established. With `unavailable`, no money cost can be stated and `buyerCostCents` is null.
BuyerCostStatus: TypeAlias = Literal["complete", "partial", "unavailable"]


# Whether a sell average and maximum come from the market's own listing statistics or from observed lowest asks.
SellBasis: TypeAlias = Literal["listing_statistic", "lowest_ask"]


# Currencies the v2 price and history reads can serve prices in.
Currency: TypeAlias = Literal["USD", "EUR", "GBP", "CHF", "RUB", "PLN", "BRL", "JPY", "NOK", "IDR", "MYR", "PHP", "SGD", "THB", "VND", "KRW", "TRY", "UAH", "MXN", "CAD", "AUD", "NZD", "CNY", "INR", "CLP", "PEN", "COP", "ZAR", "HKD", "TWD", "SAR", "AED", "SEK", "ARS", "ILS", "BYN", "KZT", "KWD", "QAR", "CRC", "UYU", "BGN", "HRK", "CZK", "DKK", "HUF", "RON"]


class PriceFx(TypedDict):
    """The one rate every converted price in a response uses. Each converted amount
    is the USD-cent value / 100 x `rate`, rounded half up to an integer in the
    minor unit of `quote`; `stdDev` is rounded to 2 decimals instead. Fields
    named `...Usd...`, `originalPriceCents` and `originalCurrency` are not
    converted."""

    base: Literal["USD"]
    quote: Currency
    # Units of `quote` per 1 USD.
    rate: float
    source: str
    rateTime: IsoDateString | None
    # Converted amounts are integers in this many decimal places of `quote`.
    minorUnitDigits: float
    rounding: Literal["half_up"]


class PriceLevel(TypedDict):
    """When the current price level started, and the level before it. Each field is absent when unknown."""

    # When this price was first observed on this market and side: the start of the current price level, not the listing time.
    priceSince: NotRequired[IsoDateString]
    # The price of the level before the current one, on the same market and side.
    previousPrice: NotRequired[Cents]
    # When `previousPrice` was first observed.
    previousPriceSince: NotRequired[IsoDateString]


class MarketPricePoint(TypedDict):
    # When this price was first observed on this market and side: the start of the current price level, not the listing time.
    priceSince: NotRequired[IsoDateString]
    # The price of the level before the current one, on the same market and side.
    previousPrice: NotRequired[Cents]
    # When `previousPrice` was first observed.
    previousPriceSince: NotRequired[IsoDateString]
    market: str
    price: Cents
    currency: str
    # Source price in minor units of `originalCurrency`, before conversion and fees.
    originalPriceCents: NotRequired[float | None]
    originalCurrency: NotRequired[str | None]
    # When the price was last read or confirmed still current. Not the age of the data.
    fetchedAt: IsoDateString
    # The last instant a fresh read would still serve this quote. An upper bound: a newer quote can replace it sooner.
    validUntil: NotRequired[IsoDateString]
    ingestedAt: NotRequired[IsoDateString]
    # Count the source reports for this quote. Null when unknown, which is not zero.
    quoteSize: NotRequired[float | None]
    # Quantity across bid price levels. Null when unknown.
    totalQuantity: NotRequired[float | None]
    # Order count across bid price levels, where the source reports one.
    totalOrdersCount: NotRequired[float | None]
    # False when the source's book was read only in part, so quantities are lower bounds.
    orderBookComplete: NotRequired[bool | None]
    ingestLatencyMs: NotRequired[float]
    isStale: NotRequired[bool]
    # When the source produced this data. Absent or null when unknown.
    sourceUpdatedAt: NotRequired[IsoDateString | None]
    sourceTimeKind: NotRequired[SourceTimeKind]
    # Age of the source's data when it was read, in seconds.
    sourceAgeSeconds: NotRequired[float | None]
    # True for a placeholder ask left out of the aggregate's average, median and deviation. It is still a real listing.
    outlier: NotRequired[bool]
    priceKind: NotRequired[QuotePriceKind]
    # True only for an ask you can buy at now. Always false on a bid.
    purchasable: NotRequired[bool]
    # CS2 asks without a `markets` filter: the best ask held by one venue with at most 3 listings, with no other ask and no bid within 10x.
    isLoneAsk: NotRequired[bool]
    # A lone ask that the item's 30-day sales do not back. It is still a real listing.
    isUnbackedLoneAsk: NotRequired[bool]
    # Bids only.
    valueKind: NotRequired[ValueKind]


class MarketAskPricePoint(TypedDict):
    # When this price was first observed on this market and side: the start of the current price level, not the listing time.
    priceSince: NotRequired[IsoDateString]
    # The price of the level before the current one, on the same market and side.
    previousPrice: NotRequired[Cents]
    # When `previousPrice` was first observed.
    previousPriceSince: NotRequired[IsoDateString]
    market: str
    price: Cents
    currency: str
    # Source price in minor units of `originalCurrency`, before conversion and fees.
    originalPriceCents: NotRequired[float | None]
    originalCurrency: NotRequired[str | None]
    # When the price was last read or confirmed still current. Not the age of the data.
    fetchedAt: IsoDateString
    # The last instant a fresh read would still serve this quote. An upper bound: a newer quote can replace it sooner.
    validUntil: NotRequired[IsoDateString]
    ingestedAt: NotRequired[IsoDateString]
    # Count the source reports for this quote. Null when unknown, which is not zero.
    quoteSize: NotRequired[float | None]
    # Quantity across bid price levels. Null when unknown.
    totalQuantity: NotRequired[float | None]
    # Order count across bid price levels, where the source reports one.
    totalOrdersCount: NotRequired[float | None]
    # False when the source's book was read only in part, so quantities are lower bounds.
    orderBookComplete: NotRequired[bool | None]
    ingestLatencyMs: NotRequired[float]
    isStale: NotRequired[bool]
    # When the source produced this data. Absent or null when unknown.
    sourceUpdatedAt: NotRequired[IsoDateString | None]
    sourceTimeKind: NotRequired[SourceTimeKind]
    # Age of the source's data when it was read, in seconds.
    sourceAgeSeconds: NotRequired[float | None]
    # True for a placeholder ask left out of the aggregate's average, median and deviation. It is still a real listing.
    outlier: NotRequired[bool]
    priceKind: NotRequired[QuotePriceKind]
    # True only for an ask you can buy at now. Always false on a bid.
    purchasable: NotRequired[bool]
    # CS2 asks without a `markets` filter: the best ask held by one venue with at most 3 listings, with no other ask and no bid within 10x.
    isLoneAsk: NotRequired[bool]
    # A lone ask that the item's 30-day sales do not back. It is still a real listing.
    isUnbackedLoneAsk: NotRequired[bool]
    # Bids only.
    valueKind: NotRequired[ValueKind]
    # CS2 only: what a buyer pays at checkout from site balance, in minor units of `currency`. Null when `buyerCostStatus` is `unavailable`.
    buyerCostCents: NotRequired[float | None]
    buyerCostStatus: NotRequired[BuyerCostStatus]
    payWith: NotRequired[PayWith]
    # CS2 `swapgg` and `itrade` only: the second-cheapest listing as fresh as this ask. Equal to `price` when two listings share the best price. Absent when only one listing is quoted.
    secondBestPrice: NotRequired[Cents]
    # CS2 `swapgg` and `itrade` only: listings as fresh as this ask priced at most 2% above it, this one included.
    listingsWithin2Percent: NotRequired[float]


class AggregatePriceData(TypedDict):
    minPrice: Cents | None
    maxPrice: Cents | None
    avgPrice: Cents | None
    medianPrice: Cents | None
    stdDev: float | None
    # `corroborated_low_cluster` when placeholder asks were left out of the average, median and deviation.
    basis: NotRequired[Literal["all_venues", "corroborated_low_cluster"]]
    marketCount: NotRequired[float]
    freshMarketCount: NotRequired[float]
    listingCount: NotRequired[float]
    updatedAt: IsoDateString
    priceKind: NotRequired[Literal["ask_statistic"]]


class LatestBestPrice(TypedDict):
    """A best ask or bid in the all-item snapshot."""

    market: str
    price: Cents
    # Source price in minor units of `originalCurrency`, before conversion. Null when the market reports USD without a native amount.
    originalPriceCents: NotRequired[float | None]
    originalCurrency: NotRequired[str | None]
    updatedAt: IsoDateString
    isStale: bool
    priceKind: NotRequired[QuotePriceKind]
    # True only for an ask you can buy at now. Always false on a bid.
    purchasable: NotRequired[bool]


class NbboBestPrice(TypedDict):
    market: str
    price: Cents
    # Source price in minor units of `originalCurrency`, before conversion. Null when the market reports USD without a native amount.
    originalPriceCents: NotRequired[float | None]
    originalCurrency: NotRequired[str | None]
    updatedAt: IsoDateString
    isStale: bool
    priceKind: NotRequired[QuotePriceKind]
    # True only for an ask you can buy at now. Always false on a bid.
    purchasable: NotRequired[bool]
    # When this price was first observed on this market and side: the start of the current price level, not the listing time.
    priceSince: NotRequired[IsoDateString]
    # The price of the level before the current one, on the same market and side.
    previousPrice: NotRequired[Cents]
    # When `previousPrice` was first observed.
    previousPriceSince: NotRequired[IsoDateString]
    # The last instant a fresh read would still serve this quote. An upper bound: a newer quote can replace it sooner.
    validUntil: NotRequired[IsoDateString]


class BestAskPrice(TypedDict):
    """A current price `bestAsk`. The buyer cost fields are CS2 only."""

    market: str
    price: Cents
    # Source price in minor units of `originalCurrency`, before conversion. Null when the market reports USD without a native amount.
    originalPriceCents: NotRequired[float | None]
    originalCurrency: NotRequired[str | None]
    updatedAt: IsoDateString
    isStale: bool
    priceKind: NotRequired[QuotePriceKind]
    # True only for an ask you can buy at now. Always false on a bid.
    purchasable: NotRequired[bool]
    # When this price was first observed on this market and side: the start of the current price level, not the listing time.
    priceSince: NotRequired[IsoDateString]
    # The price of the level before the current one, on the same market and side.
    previousPrice: NotRequired[Cents]
    # When `previousPrice` was first observed.
    previousPriceSince: NotRequired[IsoDateString]
    # The last instant a fresh read would still serve this quote. An upper bound: a newer quote can replace it sooner.
    validUntil: NotRequired[IsoDateString]
    # What a buyer pays at checkout from site balance, in minor units of `currency`. Null when `buyerCostStatus` is `unavailable`.
    buyerCostCents: NotRequired[float | None]
    # Currency of `buyerCostCents`.
    currency: NotRequired[str]
    buyerCostStatus: NotRequired[BuyerCostStatus]
    payWith: NotRequired[PayWith]


BestPrice: TypeAlias = LatestBestPrice


PaginationMeta = TypedDict(
    "PaginationMeta",
    {
        "perPage": float,
        "currentPage": float,
        "from": float,
        "to": float,
        "total": float,
        "lastPage": float,
        "prevPage": float | None,
        "nextPage": float | None,
    },
)


# Market identifiers used in pricing responses. Availability differs by game.
KNOWN_MARKETS: tuple[str, ...] = (
    "skinport",
    "skindeck",
    "buff163",
    "csfloat",
    "csdeals",
    "marketcsgo",
    "cstrade",
    "dmarket",
    "itrade",
    "lis-skins",
    "swapgg",
    "whitemarket",
    "waxpeer",
    "lootfarm",
    "rapidskins",
    "avanmarket",
    "tradeit-store",
    "tradeit-trade",
    "steamcommunity",
    "youpin",
    "49skins",
    "csmoney",
    "mannco-store",
    "rusttm",
    "rustskins",
    "steam-itemstore",
)


# A known market id, or any other string.
KnownMarket: TypeAlias = str


# Markets that expose attribute (float/fade/tag) bucket pricing.
ATTRIBUTE_MARKETS: tuple[str, ...] = (
    "buff163",
    "steamcommunity",
    "marketcsgo",
    "csfloat",
    "dmarket",
)


AttributeMarket: TypeAlias = str


# Per-market ingest status reported by `GET /v1/markets/health`. Distinct from
# the freshness endpoint's `MarketHealthStatus` (`healthy | degraded | stale`)
# in `./status` — the registry uses `live | warn | stale`.
MarketRegistryStatus: TypeAlias = Literal["live", "warn", "stale"]


class MarketHealthRowFreshnessCoverageBasis(TypedDict):
    kind: Literal["observed-active-quote-identities"]
    activeWindowHours: float
    freshWindowMinutes: float
    activeQuotes: float
    freshQuotes: float
    collectionMode: Literal["rolling-catalogue", "snapshot-feed", "unspecified"]


class MarketHealthRowCatalogCompleteness(TypedDict):
    basis: Literal["known-market-catalog"]
    referenceItems: float
    coveredItems: float
    percentage: float
    measuredAt: str


class MarketHealthRow(TypedDict):
    """One market's health row from `GET /v1/markets/health`. The `id` is the
    canonical join key used across pricing / nbbo / aggregation responses (see
    `KNOWN_MARKETS`). A market appears here once integrated, at any status."""

    id: str
    status: MarketRegistryStatus
    # ISO timestamp of the latest ingest event from this marketplace.
    lastEventAt: str | None
    # Null when the source does not establish an inventory count.
    listingsCount: float | None
    # Percentage (0-100) of the market's quotes that are fresh. Null when it has none.
    freshnessCoveragePct: float | None
    listingsCountBasis: NotRequired[Literal["observed-listings", "observed-units", "observed-listings-subset", "observed-empty"] | None]
    freshnessCoverageBasis: NotRequired[MarketHealthRowFreshnessCoverageBasis]
    # CS2 coverage of the market's known item catalog. Absent without a reference.
    catalogCompleteness: NotRequired[MarketHealthRowCatalogCompleteness]
    # 48 half-hour bars covering the trailing 24 hours, oldest first. Values are
    # 0 (stale), 1 (degraded), 2 (fresh), or null (unknown). Not provider uptime.
    healthBars: list[float | None]


# `GET /v1/markets/health` — a plain array of per-market health rows.
MarketHealthResponse: TypeAlias = list[MarketHealthRow]


class CurrentPriceParams(TypedDict):
    # Restrict the response to these market ids.
    markets: NotRequired[list[KnownMarket]]


class GameCurrentPriceParams(TypedDict):
    """Current price options of a game-scoped client, which can also convert prices."""

    # Restrict the response to these market ids.
    markets: NotRequired[list[KnownMarket]]
    # Serve prices in this currency instead of USD cents; see `PriceFx`.
    currency: NotRequired[Currency]


class LastAsk(TypedDict):
    market: str
    # The market's lowest ask when it was last seen, in USD cents or the requested currency's minor units.
    price: float
    # The 10-minute bucket the ask was last seen in, or the start of the UTC day when `resolution` is `1d`.
    observedAt: IsoDateString
    resolution: Literal["10m", "1d"]


class LastSale(TypedDict):
    market: str
    # The market's median sale price over `window`, in USD cents or the requested currency's minor units.
    price: float
    # The shortest window of the market's sale history that holds a sale.
    window: Literal["24h", "7d", "30d", "90d"]
    # Sales in `window`.
    saleCount: float
    # Sales in the 90 days before `snapshotAt`.
    saleCount90d: float
    # When the market's sale history was read. The sales fall in `window` before it.
    snapshotAt: IsoDateString


class LastKnown(TypedDict):
    """The last ask and the last sale on record for an item. Neither is a current price."""

    # The most recently seen ask on any market. Null when no market has listed the item.
    lastAsk: LastAsk | None
    # Null when no market reported a sale in the 90 days before its last read within 30 days.
    lastSale: LastSale | None


class CurrentPriceResponse(TypedDict):
    """`GET /v1/pricing/:marketHashName` (camelCase)."""

    canonicalItemId: str
    name: str
    aggregate: NotRequired[AggregatePriceData]
    markets: list[MarketAskPricePoint]
    buyOrders: NotRequired[list[MarketPricePoint]]
    bestAsk: NotRequired[BestAskPrice | None]
    bestBid: NotRequired[NbboBestPrice | None]
    spreadBps: NotRequired[float | None]
    marketCount: NotRequired[float]
    freshMarketCount: NotRequired[float]
    # CS2 only: version of the model behind `buyerCostCents`, `buyerCostStatus` and `payWith` on the asks.
    buyerCostModelVersion: NotRequired[str]
    calculatedAt: IsoDateString
    # Present only when `currency` is not USD.
    fx: NotRequired[PriceFx]
    # Present only when none of the included markets has a live ask, so `markets` is empty. Such an
    # item still returns 200; it returns 404 only when it has no live ask, no
    # bid, no past ask and no recent sale.
    lastKnown: NotRequired[LastKnown]


class PricingListingsParams(TypedDict):
    # Max listing samples to return (1–2000, default 500).
    limit: NotRequired[float]
    markets: NotRequired[list[KnownMarket]]


class ListingSticker(TypedDict):
    """A sticker or patch applied to a listed item."""

    # Market hash name, e.g. `Sticker | Crown (Foil)`.
    name: str
    # Zero-based slot.
    slot: float
    # Scrape wear in [0, 1], when the market reports it.
    wear: NotRequired[float | None]


class ListingCharm(TypedDict):
    """A charm or Sticker Slab attached to a listed item."""

    name: str
    # Zero-based attachment slot.
    slot: float
    pattern: float | None


# `4x`/`5x`: the same sticker in every one of 4 or 5 slots. `same_team`: every sticker is of one tournament team. `holo`, `foil`, `gold`: every sticker has that print.
ListingStickerCraftTag: TypeAlias = Literal["4x", "5x", "same_team", "holo", "foil", "gold"]


class ListingStickerSlotValue(TypedDict):
    slot: float
    name: str
    # Null when the name matches no catalog sticker.
    canonicalItemId: str | None
    wear: float | None
    # True when wear is above 0. `price` is still the price of a new sticker.
    scraped: bool
    # `priced`: a fresh cash ask exists. `unpriced`: a catalog sticker without one. `unmatched`: no catalog sticker.
    status: Literal["priced", "unpriced", "unmatched"]
    # Best fresh cash ask across markets; null unless `priced`.
    price: Cents | None
    market: str | None
    quoteAgeSeconds: float | None
    # The share of a new sticker's price this scraped copy is worth, from
    # `stickers.scrape()`: 1 when wear is 0 or unknown, null when the slot has no
    # price or its scrape and price band have no published factor. Absent on
    # older copy checks.
    scrapeFactor: NotRequired[float | None]


class ListingStickerValue(TypedDict):
    """What the applied stickers and patches cost to buy new today, from fresh cash asks."""

    # Sum of the priced slots. Scraped stickers are not discounted.
    totalCents: Cents
    # The part of `totalCents` from slots with wear above 0.
    scrapedTotalCents: Cents
    # `totalCents` with each priced slot times its `scrapeFactor`, rounded to the
    # cent. A slot whose factor is null counts at full price. Absent on older
    # copy checks.
    scrapeAdjustedTotalCents: NotRequired[Cents]
    # True when a slot is unpriced or unmatched, so `totalCents` leaves it out.
    partial: bool
    craftTags: list[ListingStickerCraftTag]
    # One entry per applied sticker or patch, in slot order.
    slots: list[ListingStickerSlotValue]


# CS2 color class of a paint seed, from the game files before wear. Independent of market pattern tiers.
PatternClass: TypeAlias = Literal["Blue Gem", "Blue", "Mixed", "Gold", "Gold Gem", "Fire & Ice", "Fake Fire & Ice", "Tricolor", "Blue Tip", "Red Tip", "Yellow Tip"]


class PricingListing(TypedDict):
    """CS2 listings carry the pattern measurements of their paint seed."""

    patternClass: NotRequired[PatternClass | None]
    # Blue share of the playside.
    bluePct: NotRequired[float | None]
    # Case Hardened only.
    goldPct: NotRequired[float | None]
    # Case Hardened only.
    purplePct: NotRequired[float | None]
    # Blue share of the backside.
    backsideBluePct: NotRequired[float | None]
    # Case Hardened only.
    backsideGoldPct: NotRequired[float | None]
    # Case Hardened only.
    backsidePurplePct: NotRequired[float | None]
    # Marble Fade only: shares of the playside blade tip.
    redTipPct: NotRequired[float | None]
    blueTipPct: NotRequired[float | None]
    yellowTipPct: NotRequired[float | None]
    # Version of the measurement method.
    patternMethodVersion: NotRequired[float | None]
    # CS2 depot manifest the measurement was taken from.
    patternGameBuild: NotRequired[str | None]
    listingId: str | None
    market: str
    price: Cents
    currency: Literal["USD"]
    # `price` in the market's own currency and minor unit, before conversion.
    originalPriceCents: float | None
    originalCurrency: str | None
    floatValue: float | None
    paintSeed: float | None
    paintIndex: float | None
    inspectLink: str | None
    listingUrl: str | None
    stickers: list[ListingSticker]
    charms: list[ListingCharm]
    # CS2 only. Null when the listing has no stickers, and on `ask` rows.
    stickerValue: ListingStickerValue | None
    isStatTrak: bool
    fetchedAt: IsoDateString
    isStale: bool
    # `listing` for a single listing, `ask` for a market's lowest-ask row.
    priceKind: NotRequired[Literal["ask", "listing"]]
    purchasable: NotRequired[bool]


class PricingTierListing(TypedDict):
    """A listing of a pattern tier of the requested item."""

    patternClass: NotRequired[PatternClass | None]
    # Blue share of the playside.
    bluePct: NotRequired[float | None]
    # Case Hardened only.
    goldPct: NotRequired[float | None]
    # Case Hardened only.
    purplePct: NotRequired[float | None]
    # Blue share of the backside.
    backsideBluePct: NotRequired[float | None]
    # Case Hardened only.
    backsideGoldPct: NotRequired[float | None]
    # Case Hardened only.
    backsidePurplePct: NotRequired[float | None]
    # Marble Fade only: shares of the playside blade tip.
    redTipPct: NotRequired[float | None]
    blueTipPct: NotRequired[float | None]
    yellowTipPct: NotRequired[float | None]
    # Version of the measurement method.
    patternMethodVersion: NotRequired[float | None]
    # CS2 depot manifest the measurement was taken from.
    patternGameBuild: NotRequired[str | None]
    listingId: str | None
    market: str
    price: Cents
    currency: Literal["USD"]
    # `price` in the market's own currency and minor unit, before conversion.
    originalPriceCents: float | None
    originalCurrency: str | None
    floatValue: float | None
    paintSeed: float | None
    paintIndex: float | None
    inspectLink: str | None
    listingUrl: str | None
    stickers: list[ListingSticker]
    charms: list[ListingCharm]
    # CS2 only. Null when the listing has no stickers, and on `ask` rows.
    stickerValue: ListingStickerValue | None
    isStatTrak: bool
    fetchedAt: IsoDateString
    isStale: bool
    # `listing` for a single listing, `ask` for a market's lowest-ask row.
    priceKind: NotRequired[Literal["ask", "listing"]]
    purchasable: NotRequired[bool]
    tierName: str
    # 1 is the rarest pattern group.
    tierLevel: float
    tierCanonicalItemId: str
    tierMarketHashName: str


class PricingListingFloatCoverage(TypedDict):
    coverage: Literal["none", "partial", "complete"]
    sampledListings: float
    listingsWithFloat: float
    marketsWithFloat: list[str]
    marketsWithoutFloat: list[str]


class PricingListingObservedFloatSource(TypedDict):
    market: str
    price: Cents
    fetchedAt: IsoDateString
    isStale: bool


class PricingListingFloatSummary(TypedDict):
    observed: float
    itemMin: float | None
    itemMax: float | None
    observedSource: PricingListingObservedFloatSource


class PricingListingsResponse(TypedDict):
    """`GET /v1/pricing/:marketHashName/listings` (camelCase)."""

    marketHashName: str
    canonicalItemId: str
    totalListings: float
    sampledListings: float
    floatCoverage: PricingListingFloatCoverage
    floatSummary: PricingListingFloatSummary | None
    listings: list[PricingListing]
    tierListings: list[PricingTierListing]
    calculatedAt: IsoDateString


# Games supported by the v2 pricing API.
Game: TypeAlias = Literal["cs2", "rust"]


class LatestPricesParams(TypedDict):
    game: Game
    # Serve prices in this currency instead of USD cents; see `PriceFx`.
    currency: NotRequired[Currency]
    # `priceLevels` adds the `PriceLevel` fields to every `markets[]` and `buyOrders[]` point.
    include: NotRequired[Literal["priceLevels"]]
    # ETag from the preceding snapshot of the same currency and `include`. HTTP 304 returns null.
    ifNoneMatch: NotRequired[str]


class LatestPricePoint(TypedDict):
    """Fields shared by every quote in the all-item snapshot. The `PriceLevel` fields come only with `include: "priceLevels"`."""

    # When this price was first observed on this market and side: the start of the current price level, not the listing time.
    priceSince: NotRequired[IsoDateString]
    # The price of the level before the current one, on the same market and side.
    previousPrice: NotRequired[Cents]
    # When `previousPrice` was first observed.
    previousPriceSince: NotRequired[IsoDateString]
    market: str
    price: Cents
    # When the price was last read or confirmed still current. Not the age of the data.
    fetchedAt: IsoDateString
    # Whether the quote was older than 30 minutes when the snapshot was built.
    isStale: bool
    # Source price in minor units of `originalCurrency`, before conversion and fees.
    originalPriceCents: NotRequired[float]
    originalCurrency: NotRequired[str]
    # When the source produced this data. Absent when unknown.
    sourceUpdatedAt: NotRequired[IsoDateString]


class LatestPriceAskPoint(TypedDict):
    # When this price was first observed on this market and side: the start of the current price level, not the listing time.
    priceSince: NotRequired[IsoDateString]
    # The price of the level before the current one, on the same market and side.
    previousPrice: NotRequired[Cents]
    # When `previousPrice` was first observed.
    previousPriceSince: NotRequired[IsoDateString]
    market: str
    price: Cents
    # When the price was last read or confirmed still current. Not the age of the data.
    fetchedAt: IsoDateString
    # Whether the quote was older than 30 minutes when the snapshot was built.
    isStale: bool
    # Source price in minor units of `originalCurrency`, before conversion and fees.
    originalPriceCents: NotRequired[float]
    originalCurrency: NotRequired[str]
    # When the source produced this data. Absent when unknown.
    sourceUpdatedAt: NotRequired[IsoDateString]
    quoteSize: float
    # True for a placeholder ask far above the corroborated cheaper asks. It is still a real listing.
    outlier: NotRequired[bool]
    # Present, and false, only when the ask cannot be bought now.
    purchasable: NotRequired[Literal[False]]


class LatestPriceBidPoint(TypedDict):
    # When this price was first observed on this market and side: the start of the current price level, not the listing time.
    priceSince: NotRequired[IsoDateString]
    # The price of the level before the current one, on the same market and side.
    previousPrice: NotRequired[Cents]
    # When `previousPrice` was first observed.
    previousPriceSince: NotRequired[IsoDateString]
    market: str
    price: Cents
    # When the price was last read or confirmed still current. Not the age of the data.
    fetchedAt: IsoDateString
    # Whether the quote was older than 30 minutes when the snapshot was built.
    isStale: bool
    # Source price in minor units of `originalCurrency`, before conversion and fees.
    originalPriceCents: NotRequired[float]
    originalCurrency: NotRequired[str]
    # When the source produced this data. Absent when unknown.
    sourceUpdatedAt: NotRequired[IsoDateString]
    # Null when unknown, which is not zero.
    quoteSize: float | None
    # Quantity across bid price levels. Null when unknown.
    totalQuantity: float | None
    totalOrdersCount: NotRequired[float]
    # False when the source's book was read only in part, so quantities are lower bounds.
    orderBookComplete: NotRequired[bool]
    sourceTimeKind: NotRequired[SourceTimeKind]
    # Age of the source's data when it was read, in seconds.
    sourceAgeSeconds: NotRequired[float]
    valueKind: NotRequired[ValueKind]


class LatestPriceItem(TypedDict):
    # Market hash name.
    name: str
    canonicalItemId: str
    bestAsk: LatestBestPrice | None
    # Best bid among markets that pay out in cash.
    bestBid: LatestBestPrice | None
    markets: list[LatestPriceAskPoint]
    buyOrders: list[LatestPriceBidPoint]


class LatestPriceBuyerTerms(TypedDict):
    """The buyer terms every CS2 ask on one market shares."""

    buyerCostStatus: BuyerCostStatus
    payWith: PayWith


class LatestPricesResponse(TypedDict):
    """`GET /v2/prices/latest`: every item of one game that has a servable quote."""

    # When the oldest read in the snapshot started. A quote's `fetchedAt` can be later.
    generatedAt: IsoDateString
    game: Game
    # Currency of every price: USD, or the requested currency.
    currency: Currency
    # Present only when `currency` is not USD.
    fx: NotRequired[PriceFx]
    # Ordered by `canonicalItemId`.
    items: list[LatestPriceItem]
    itemCount: float
    # CS2 only: version of the model behind `buyerTerms`.
    buyerCostModelVersion: NotRequired[str]
    # CS2 only: buyer terms by market, for every market with an ask in `markets[]`. An ask's buyer cost is its price unless its market's `buyerCostStatus` is `unavailable`.
    buyerTerms: NotRequired[dict[str, LatestPriceBuyerTerms]]


class OutOfStockParams(TypedDict):
    game: Game
    # 1–5000, default 1000.
    limit: NotRequired[float]
    # 0–100000, default 0.
    offset: NotRequired[float]


class OutOfStockItem(TypedDict):
    canonicalItemId: str
    # Market hash name.
    name: str
    # The live best cash bid, as in `LatestPriceItem`.
    bestBid: LatestBestPrice | None
    # Every live bid, Steam Wallet and trade-credit bids included.
    buyOrders: list[LatestPriceBidPoint]
    lastKnown: LastKnown


class OutOfStockResponse(TypedDict):
    """`GET /v2/prices/out-of-stock`: every item of one game with no live ask on
    any market and at least a bid, a past ask or a recent sale."""

    game: Game
    # `generatedAt` of the snapshot that found these items with no ask.
    snapshotGeneratedAt: IsoDateString
    # When the list was built, about every 10 minutes.
    builtAt: IsoDateString
    # Items in the whole list.
    total: float
    offset: float
    limit: float
    items: list[OutOfStockItem]


class PricesRollingParams(TypedDict):
    game: Game
    # ETag of a file you already hold. HTTP 304 returns null.
    ifNoneMatch: NotRequired[str]


# `complete`: the window lies inside what is captured for the source.
# `lower_bound`: the source was watched for the whole window, but markets do
# not report every sale. `partial_window`: the window starts before capture
# began, so it holds only what the market's history still returned.
RollingCompleteness: TypeAlias = Literal["complete", "lower_bound", "partial_window"]


class RollingWindow(TypedDict):
    # Days with an ask, sales or units, as the row's `countBasis` says.
    count: float
    # The native median in the row's `currency`, as exact decimal text. Null is unknown, not zero.
    median: str | None
    # The median in USD cents at the rate of `fxDate`. Null without a value or a rate.
    usdCentsMedian: Cents | None
    completeness: RollingCompleteness


RollingAskWindow: TypeAlias = Literal["7d", "30d", "90d"]


RollingSaleWindow: TypeAlias = Literal["180d", "365d"] | RollingAskWindow


class RollingRowBase(TypedDict):
    game: Game
    # The last closed UTC day every window includes, `YYYY-MM-DD`.
    windowEnd: str
    itemId: str | None
    itemName: str | None
    phase: str | None
    paintIndex: float | None
    market: str
    currency: str
    # The UTC day of the rate a non-USD median was converted at.
    fxDate: str | None


class RollingAskRow(TypedDict):
    """One market's daily lowest asks: each window is the median of those days."""

    game: Game
    # The last closed UTC day every window includes, `YYYY-MM-DD`.
    windowEnd: str
    itemId: str | None
    itemName: str | None
    phase: str | None
    paintIndex: float | None
    market: str
    currency: str
    # The UTC day of the rate a non-USD median was converted at.
    fxDate: str | None
    kind: Literal["ask"]
    evidence: Literal["quotes"]
    basis: Literal["daily_lowest_ask"]
    countBasis: Literal["days"]
    lanes: None
    side: None
    economicBasis: None
    windows: dict[RollingAskWindow, RollingWindow]


class RollingSalesRow(TypedDict):
    """One market lane group and side: each window is the exact median of its sales."""

    game: Game
    # The last closed UTC day every window includes, `YYYY-MM-DD`.
    windowEnd: str
    itemId: str | None
    itemName: str | None
    phase: str | None
    paintIndex: float | None
    market: str
    currency: str
    # The UTC day of the rate a non-USD median was converted at.
    fxDate: str | None
    kind: Literal["sale"]
    evidence: Literal["sales"]
    basis: Literal["sale_prices"]
    countBasis: Literal["sales"]
    lanes: list[str]
    side: str
    economicBasis: str
    windows: dict[RollingSaleWindow, RollingWindow]


class RollingPointsRow(TypedDict):
    """A market's own median series: each window is the unit-weighted median of its points."""

    game: Game
    # The last closed UTC day every window includes, `YYYY-MM-DD`.
    windowEnd: str
    itemId: str | None
    itemName: str | None
    phase: str | None
    paintIndex: float | None
    market: str
    currency: str
    # The UTC day of the rate a non-USD median was converted at.
    fxDate: str | None
    kind: Literal["sale"]
    evidence: Literal["points"]
    basis: Literal["unit_weighted_point_medians"]
    countBasis: Literal["units"]
    lanes: list[str]
    side: None
    economicBasis: str
    windows: dict[RollingSaleWindow, RollingWindow]


# One line of the rolling statistics file. Markets and evidence are never
# combined; an item or market without a row is unknown.
PricesRollingRow: TypeAlias = RollingAskRow | RollingSalesRow | RollingPointsRow


class PricesRollingFile(TypedDict):
    # Send it as `ifNoneMatch` to skip an unchanged file.
    etag: str | None
    # The last closed UTC day the windows include.
    windowEnd: str | None
    # Archive receipts after this time are not in the file.
    receivedThrough: IsoDateString | None
    rows: list[PricesRollingRow]


class PricesDailyParams(TypedDict):
    game: Game
    # A closed UTC day, `YYYY-MM-DD`: yesterday or earlier.
    date: str
    # ETag of a file you already hold. HTTP 304 returns null.
    ifNoneMatch: NotRequired[str]


class PricesDailyRow(TypedDict):
    """One line of the daily closing quotes file: one item on one market. Every
    field is present; null is unknown, never zero. Prices are whole USD cents."""

    # The UTC day, `YYYY-MM-DD`.
    date: str
    game: Game
    itemId: str
    itemName: str
    # The CS2 variant, such as a Doppler phase, when the market name covers several.
    phase: str | None
    market: str
    # The day's lowest ask.
    askLowUsdCents: Cents | None
    # The lowest ask in the day's last 10-minute interval that had one.
    askCloseUsdCents: Cents | None
    # The start of that interval.
    askCloseAt: IsoDateString | None
    # The highest listing count seen that day.
    askListings: float | None
    # The day's highest bid.
    bidHighUsdCents: Cents | None
    # The highest bid in the day's last 10-minute interval that had one.
    bidCloseUsdCents: Cents | None
    bidCloseAt: IsoDateString | None


class PricesDailyFile(TypedDict):
    # Send it as `ifNoneMatch` to skip an unchanged file.
    etag: str | None
    # The ETag without quotes: the day's `version` in the list of days.
    version: str | None
    # False until the day is confirmed, about 25 hours after it ends.
    final: bool
    rows: list[PricesDailyRow]


PricesDailyDaysParams = TypedDict(
    "PricesDailyDaysParams",
    {
        "game": Game,
        # First UTC day to list, `YYYY-MM-DD`. Defaults to the first.
        "from": NotRequired[str],
        # Last UTC day to list, `YYYY-MM-DD`. Defaults to the latest.
        "to": NotRequired[str],
        # ETag of a list you already hold. HTTP 304 returns null.
        "ifNoneMatch": NotRequired[str],
    },
)


class PricesDailyMarket(TypedDict):
    """One market's lines in a day's file."""

    market: str
    # Lines with an ask.
    asks: float
    # Lines with a bid.
    bids: float
    # UTC hours of the day, 0 to 24, with at least one reading from the market.
    # Null when unknown. A missing hour is not proof the market was down.
    hoursWithReadings: float | None


class PricesDailyDay(TypedDict):
    # `YYYY-MM-DD`.
    date: str
    # Changes only when the file's content does.
    version: str
    final: bool
    # Lines in the file.
    rows: float
    # Size of the gzip file.
    bytes: float
    # When this version was built.
    generatedAt: IsoDateString
    markets: list[PricesDailyMarket]


class PricesDailyDaysResponse(TypedDict):
    game: Game
    # Oldest first.
    days: list[PricesDailyDay]


LatestPricesFeedSide: TypeAlias = Literal["ask", "bid"]


class LatestPricesFeedFilter(TypedDict):
    """Which changes a change feed sends. Every field left out selects everything."""

    # Changes to `markets` and `buyOrders` of these markets only.
    markets: NotRequired[list[str]]
    # canonicalItemIds, at most 1,000.
    items: NotRequired[list[str]]
    # `ask` covers `markets` and `bestAsk`, `bid` covers `buyOrders` and `bestBid`.
    sides: NotRequired[list[LatestPricesFeedSide]]
    # Whether `bestAsk` and `bestBid` changes are sent. Defaults to true without `markets`, false with it.
    best: NotRequired[bool]


class LatestPricesChangesParams(TypedDict):
    # Changes to `markets` and `buyOrders` of these markets only.
    markets: NotRequired[list[str]]
    # canonicalItemIds, at most 1,000.
    items: NotRequired[list[str]]
    # `ask` covers `markets` and `bestAsk`, `bid` covers `buyOrders` and `bestBid`.
    sides: NotRequired[list[LatestPricesFeedSide]]
    # Whether `bestAsk` and `bestBid` changes are sent. Defaults to true without `markets`, false with it.
    best: NotRequired[bool]
    game: Game
    # The ETag of a default `latestAll()` snapshot, or the `to` of the last link applied.
    since: str


class LatestPricesChangeBase(TypedDict):
    # `<chain>:<seq>:<index>`, the same in every replay and under every filter.
    id: str
    # canonicalItemId of the item.
    item: str


class LatestPricesChangeName(TypedDict):
    """One replaced field of one item. A null value removes it; a null name removes the item."""

    # `<chain>:<seq>:<index>`, the same in every replay and under every filter.
    id: str
    # canonicalItemId of the item.
    item: str
    field: Literal["name"]
    value: str | None


class LatestPricesChangeBestAsk(TypedDict):
    """One replaced field of one item. A null value removes it; a null name removes the item."""

    # `<chain>:<seq>:<index>`, the same in every replay and under every filter.
    id: str
    # canonicalItemId of the item.
    item: str
    field: Literal["bestAsk", "bestBid"]
    value: LatestBestPrice | None


class LatestPricesChangeMarkets(TypedDict):
    """One replaced field of one item. A null value removes it; a null name removes the item."""

    # `<chain>:<seq>:<index>`, the same in every replay and under every filter.
    id: str
    # canonicalItemId of the item.
    item: str
    field: Literal["markets"]
    market: str
    value: LatestPriceAskPoint | None


class LatestPricesChangeBuyOrders(TypedDict):
    """One replaced field of one item. A null value removes it; a null name removes the item."""

    # `<chain>:<seq>:<index>`, the same in every replay and under every filter.
    id: str
    # canonicalItemId of the item.
    item: str
    field: Literal["buyOrders"]
    market: str
    value: LatestPriceBidPoint | None


# One replaced field of one item. A null value removes it; a null name removes the item.
LatestPricesChange: TypeAlias = LatestPricesChangeName | LatestPricesChangeBestAsk | LatestPricesChangeMarkets | LatestPricesChangeBuyOrders


# Every change between two consecutive published snapshots.
LatestPricesLink = TypedDict(
    "LatestPricesLink",
    {
        "type": Literal["link"],
        "game": Game,
        "seq": float,
        # The snapshot version this link applies to.
        "from": str,
        # The snapshot version this link produces: the next cursor.
        "to": str,
        # `generatedAt` of the snapshot `to`.
        "generatedAt": IsoDateString,
        # The snapshot's top-level fields other than `generatedAt`, `game`, `items` and `itemCount`, when they changed.
        "envelope": NotRequired[dict[str, Any]],
        "changes": list[LatestPricesChange],
    },
)


class LatestPricesChangesResponse(TypedDict):
    """`GET /v2/prices/latest/changes`: at most 20 links after `since`."""

    game: Game
    since: str
    # The cursor after the last link returned.
    head: str
    # False while more links follow: call again with `head`.
    complete: bool
    retentionSeconds: float
    links: list[LatestPricesLink]


# Why a feed sent a reset: the cursor cannot be resumed and a new snapshot is needed.
LatestPricesFeedResetReason: TypeAlias = Literal["cursor_unknown", "chain_break", "gap"]


class LatestPricesHelloFilter(TypedDict):
    markets: list[str] | None
    # How many items are selected.
    items: float | None
    sides: list[LatestPricesFeedSide] | None
    best: bool


class LatestPricesHello(TypedDict):
    """The first `prices.stream()` message after a resumable `since`."""

    type: Literal["hello"]
    game: Game
    since: str
    # The cursor after the last link already waiting to be sent.
    head: str
    retentionSeconds: float
    # The filter the socket applies; null where it selects everything.
    filter: LatestPricesHelloFilter


class LatestPricesReset(TypedDict):
    """Sent before the socket closes with code 4009: load a new snapshot."""

    type: Literal["reset"]
    game: Game
    reason: LatestPricesFeedResetReason


# A message of the `prices.stream()` WebSocket; narrow on `type`.
LatestPricesStreamMessage: TypeAlias = LatestPricesHello | LatestPricesLink | LatestPricesReset


SalesStreamLane: TypeAlias = Literal["feed", "history"]


class SalesStreamParams(TypedDict):
    game: Game
    # The last cursor processed with these filters.
    after: NotRequired[str]
    markets: NotRequired[list[str]]
    # Defaults to sale feeds. Include `history` for sales first seen in market history.
    lanes: NotRequired[list[SalesStreamLane]]
    # Excludes sales without a USD price.
    minPriceCents: NotRequired[Cents]


class SalesStreamChangesParams(TypedDict):
    game: Game
    # The last cursor processed with these filters.
    after: NotRequired[str]
    markets: NotRequired[list[str]]
    # Defaults to sale feeds. Include `history` for sales first seen in market history.
    lanes: NotRequired[list[SalesStreamLane]]
    # Excludes sales without a USD price.
    minPriceCents: NotRequired[Cents]
    # Sales per page, 1 to 1000. Free and Developer always use 1000.
    limit: NotRequired[float]


class SalesStreamSalePrice(TypedDict):
    amount: str
    currency: str


class SalesStreamSale(TypedDict):
    """A sale in receipt order, which can differ from the order of `soldAt`."""

    # Stream position. A repeated id is the same sale.
    id: str
    game: Game
    market: str
    lane: SalesStreamLane
    saleKey: str
    # Zero-based index among equal sales reported together with the same saleKey.
    occurrence: float
    canonicalItemId: str | None
    marketHashName: str
    phase: str | None
    paintIndex: float | None
    # The market's exact price in its own currency.
    price: SalesStreamSalePrice
    usdCents: Cents | None
    usdBasis: Literal["native", "venue", "fx"] | None
    quantity: float | None
    side: Literal["sell_listing", "buy_order", "unknown"]
    soldAt: IsoDateString
    # For `observed_receipt` the market supplies no time and soldAt is receivedAt.
    timeBasis: Literal["provider_utc", "provider_unix_seconds", "provider_label_unresolved_offset", "observed_receipt"]
    receivedAt: IsoDateString
    floatValue: float | None
    paintSeed: float | None


class SalesStreamChangesResponse(TypedDict):
    game: Game
    after: str | None
    # The last sale considered, including sales skipped by the filter.
    cursor: str
    complete: bool
    retentionSeconds: float
    sales: list[SalesStreamSale]


class SalesStreamHelloFilter(TypedDict):
    markets: list[str] | None
    lanes: list[SalesStreamLane]
    minPriceCents: Cents | None


class SalesStreamHello(TypedDict):
    type: Literal["hello"]
    game: Game
    after: str | None
    # Newest sale held when the socket opened, before any replay.
    head: str | None
    filter: SalesStreamHelloFilter
    retentionSeconds: float


class SalesStreamSalesMessage(TypedDict):
    type: Literal["sales"]
    game: Game
    cursor: str
    sales: list[SalesStreamSale]


class SalesStreamCursorMessage(TypedDict):
    """Advances the cursor even when no sales match the filter."""

    type: Literal["cursor"]
    game: Game
    cursor: str


class SalesStreamReset(TypedDict):
    type: Literal["reset"]
    game: Game
    reason: Literal["cursor_expired"]


SalesStreamMessage: TypeAlias = SalesStreamHello | SalesStreamSalesMessage | SalesStreamCursorMessage | SalesStreamReset


class SalesDailyParams(TypedDict):
    game: Game
    # A closed UTC day, `YYYY-MM-DD`: yesterday or earlier.
    date: str
    # ETag of a file you already hold. HTTP 304 returns null.
    ifNoneMatch: NotRequired[str]


class SalesDailyRow(TypedDict):
    """One line of the daily sales file. Every field is present; null is unknown,
    never zero. An item or market without a row is unknown for the day."""

    # The UTC day, `YYYY-MM-DD`.
    date: str
    game: Game
    # The item's title as the market reported it.
    itemName: str
    phase: str | None
    paintIndex: float | None
    # The catalog item id when exactly one item matches `itemName`.
    itemId: str | None
    market: str
    # The market's lanes in this row. Several when the market's sale feeds are merged.
    lanes: list[str]
    # `sales`: counted sales. `points`: the market's own statistics for the day.
    evidence: Literal["sales", "points"]
    # Set on `sales` rows.
    side: str | None
    # The market's statistic, set on `points` rows.
    statistic: str | None
    # Point resolutions, set on `points` rows.
    resolutions: list[str] | None
    # Number of points, set on `points` rows.
    points: float | None
    count: float | None
    # What `count` counts. Null exactly when `count` is null.
    countBasis: Literal["sales", "units"] | None
    # The count is a lower bound: the source may have more sales that day.
    completeness: Literal["lower_bound"]
    economicBasis: str
    currency: str
    # Native amounts in `currency`, as exact decimal strings.
    priceMin: str
    priceMax: str
    priceMedian: str | None
    priceMean: str | None
    # USD cents at the historical rate of `fxDate`. Null without a rate.
    usdCentsMin: Cents | None
    usdCentsMax: Cents | None
    usdCentsMedian: Cents | None
    usdCentsMean: Cents | None
    fxDate: str | None
    firstAt: IsoDateString
    lastAt: IsoDateString


class SalesDailyFile(TypedDict):
    # Send it as `ifNoneMatch` to skip an unchanged file.
    etag: str | None
    # False while the day is provisional. The final build adds late sales and
    # changes the ETag.
    final: bool
    # Archive receipts after this time are not in the file.
    receivedThrough: IsoDateString | None
    rows: list[SalesDailyRow]


# Venues whose sales name the stickers applied to the sold item.
CraftSaleVenue: TypeAlias = Literal["csfloat", "dmarket"]


CraftSalesFilters = TypedDict(
    "CraftSalesFilters",
    {
        # Weapon or item kind, case-insensitive, without StatTrak™, Souvenir or ★: `AK-47`, `Karambit`.
        "weapon": NotRequired[str],
        # Exact item name.
        "marketHashName": NotRequired[str],
        # Defaults to both venues.
        "markets": NotRequired[list[CraftSaleVenue]],
        # Inclusive start: a date or a timestamp with a zone. Defaults to 90 days before `to`.
        "from": NotRequired[datetime | str],
        # Exclusive end. Defaults to now. The range spans at most 366 days.
        "to": NotRequired[datetime | str],
        # 1 to 200, default 50.
        "limit": NotRequired[float],
        # `nextCursor` of the previous page. Send the same filters with it.
        "cursor": NotRequired[str],
    },
)


CraftSalesByStickerParams = TypedDict(
    "CraftSalesByStickerParams",
    {
        # Weapon or item kind, case-insensitive, without StatTrak™, Souvenir or ★: `AK-47`, `Karambit`.
        "weapon": NotRequired[str],
        # Exact item name.
        "marketHashName": NotRequired[str],
        # Defaults to both venues.
        "markets": NotRequired[list[CraftSaleVenue]],
        # Inclusive start: a date or a timestamp with a zone. Defaults to 90 days before `to`.
        "from": NotRequired[datetime | str],
        # Exclusive end. Defaults to now. The range spans at most 366 days.
        "to": NotRequired[datetime | str],
        # 1 to 200, default 50.
        "limit": NotRequired[float],
        # `nextCursor` of the previous page. Send the same filters with it.
        "cursor": NotRequired[str],
        # A sticker kit id (digits), or part of a sticker or patch name, case-insensitive.
        "sticker": str,
        "craftTag": NotRequired[ListingStickerCraftTag],
        # The fewest applied stickers that match `sticker`, 1 to 5.
        "slots": NotRequired[float],
    },
)


CraftSalesByCraftTagParams = TypedDict(
    "CraftSalesByCraftTagParams",
    {
        # Weapon or item kind, case-insensitive, without StatTrak™, Souvenir or ★: `AK-47`, `Karambit`.
        "weapon": NotRequired[str],
        # Exact item name.
        "marketHashName": NotRequired[str],
        # Defaults to both venues.
        "markets": NotRequired[list[CraftSaleVenue]],
        # Inclusive start: a date or a timestamp with a zone. Defaults to 90 days before `to`.
        "from": NotRequired[datetime | str],
        # Exclusive end. Defaults to now. The range spans at most 366 days.
        "to": NotRequired[datetime | str],
        # 1 to 200, default 50.
        "limit": NotRequired[float],
        # `nextCursor` of the previous page. Send the same filters with it.
        "cursor": NotRequired[str],
        "sticker": NotRequired[None],
        "craftTag": ListingStickerCraftTag,
        # Needs `sticker`.
        "slots": NotRequired[None],
    },
)


# Name `sticker`, `craftTag` or both.
CraftSalesParams: TypeAlias = CraftSalesByStickerParams | CraftSalesByCraftTagParams


class CraftSaleSticker(TypedDict):
    # Zero-based slot; null where the venue reports none (DMarket).
    slot: float | None
    # Catalog name, or the venue's name if unmatched.
    name: str
    # 0 is unscraped. Null where the venue does not report it.
    wear: float | None
    canonicalItemId: str | None
    kitId: float | None
    # The sticker's value at the sale date.
    valueUsdCents: Cents | None
    # `sale_median_30d`: the median of 3 or more loose sales over the 30 days to
    # the sale day. `cash_ask_low`: otherwise, its lowest cash ask on the sale
    # day or the latest of the 6 days before with one.
    valueBasis: Literal["sale_median_30d", "cash_ask_low"] | None


class CraftSaleStickerValue(TypedDict):
    # The summed sticker values at the sale date.
    usdCents: Cents
    # `includes_ask` when a sticker value is an ask, which can sit well above what it would sell for.
    basis: Literal["sales", "includes_ask"]


class CraftSalePlainCopy(TypedDict):
    """The price of the same item without known stickers around the sale day."""

    usdCents: Cents
    # The median over the 7 days to the sale day, or 30 days when 7 hold fewer than 3 sales.
    basis: Literal["sale_median_7d", "sale_median_30d"]
    # Sales behind the median.
    sales: float


class CraftSalePrice(TypedDict):
    amount: str
    currency: str


class CraftSale(TypedDict):
    # Stable id of the sale.
    id: str
    itemName: str
    itemId: str | None
    slug: str | None
    # Doppler phase or gem.
    phase: str | None
    venue: CraftSaleVenue
    soldAt: IsoDateString
    # As the venue reported it, `amount` as an exact decimal string.
    price: CraftSalePrice
    # At the FX rate of the UTC sale day.
    usdCents: Cents | None
    floatValue: float | None
    paintSeed: float | None
    # In slot order where the venue reports slots.
    stickers: list[CraftSaleSticker]
    craftTags: list[ListingStickerCraftTag]
    stickerValue: CraftSaleStickerValue | None
    # Why `stickerValue` is null.
    stickerValueReason: Literal["sticker_unmatched", "sticker_value_unknown"] | None
    plainCopy: CraftSalePlainCopy | None
    # `(usdCents - plainCopy.usdCents) / stickerValue.usdCents`: the share of the
    # sticker value paid over a plain copy. Negative when the sale was under it.
    stickerValueShare: float | None
    # Why `stickerValueShare` is null. `sticker_value_too_small`: under 100 cents.
    shareReason: Literal["no_usd", "plain_price_unknown", "sticker_unmatched", "sticker_value_unknown", "sticker_value_too_small"] | None


class CraftRange(TypedDict):
    min: float
    median: float
    max: float


class CraftSummary(TypedDict):
    # Null for every matching sale.
    craftTag: ListingStickerCraftTag | None
    sales: float
    # Distinct skins: one item, float and seed. A sale without a float counts once.
    copies: float
    # Over the sales with a USD value.
    priceUsdCents: CraftRange | None
    # Sales whose share uses sticker values from loose sales only.
    shareSales: float
    # `stickerValueShare` over the `shareSales`.
    share: CraftRange | None


class CraftSalesResponseSummary(TypedDict):
    all: CraftSummary
    byCraftTag: list[CraftSummary]


CraftSalesResponse = TypedDict(
    "CraftSalesResponse",
    {
        "from": IsoDateString,
        "to": IsoDateString,
        # Sales before this UTC day name no stickers and are not searched.
        "coverageFrom": str,
        # Over every matching sale, not only this page.
        "summary": CraftSalesResponseSummary,
        # Newest first.
        "sales": list[CraftSale],
        "nextCursor": str | None,
    },
)


# Name exactly one of `id`, `slug` or `marketHashName`.
SalesCoverageParams = TypedDict(
    "SalesCoverageParams",
    {
        # Defaults to `cs2`.
        "game": NotRequired[Game],
        "id": NotRequired[str],
        "slug": NotRequired[str],
        "marketHashName": NotRequired[str],
        # Defaults to every market with a sale source for the game.
        "markets": NotRequired[list[str]],
        # Inclusive start. Defaults to seven days before `to`; the range spans at most 31 days.
        "from": NotRequired[str],
        # Exclusive end. Defaults to now.
        "to": NotRequired[str],
        # Latest receipt time to count. Defaults to two minutes ago.
        "receivedThrough": NotRequired[str],
    },
)


class SalesInterval(TypedDict):
    oldest: IsoDateString
    newest: IsoDateString


class SalesObserved(TypedDict):
    count: float
    unit: Literal["sales", "points"]
    basis: Literal["complete", "lower_bound"]
    interval: SalesInterval | None


class SalesLaneCoverageLatestExhaustiveWindow(TypedDict):
    start: IsoDateString
    end: IsoDateString


class SalesLaneCoverage(TypedDict):
    """One source lane of a market's sale archive."""

    market: str
    lane: str
    kind: Literal["sale", "aggregate"]
    queryScope: Literal["item", "market", "mixed"]
    economicBasis: Literal["cash", "steam_wallet"]
    completeResponses: float
    incompleteResponses: float
    emptyResponses: float
    rejectedRows: float
    truncatedResponses: float
    strongestCoverage: Literal["unknown", "partial", "exhaustive_window"]
    completeness: Literal["complete", "lower_bound"]
    coveredInterval: SalesInterval | None
    latestExhaustiveWindow: SalesLaneCoverageLatestExhaustiveWindow | None
    latestCompleteReceipt: IsoDateString | None
    latestIncompleteReceipt: IsoDateString | None
    receiptAgeSeconds: float | None
    latestSourceAsOf: IsoDateString | None
    # True for the lanes that trades read.
    selected: bool
    observed: SalesObserved


class SalesMergedSales(TypedDict):
    """The selected lanes of a market read as one series."""

    lanes: list[str]
    strongestCoverage: Literal["unknown", "partial", "exhaustive_window"]
    completeness: Literal["complete", "lower_bound"]
    observed: SalesObserved


class SalesPatternCount(TypedDict):
    # A `PatternClass`, or null for sales without a usable paint seed or finish.
    patternClass: str | None
    count: float


class SalesMarketCoverage(TypedDict):
    market: str
    availability: Literal["observed", "unknown"]
    itemNames: list[str]
    lanes: list[SalesLaneCoverage]
    limitations: list[Literal["no_listing_title", "no_acquisition", "no_complete_acquisition", "market_scope_only"]]
    # Present when trades read more than one lane of the market.
    mergedSales: NotRequired[SalesMergedSales]
    # CS2: sales of the selected lanes by pattern class, each sale once.
    # Absent without a selected lane, for a finish without measured patterns,
    # or when the breakdown is unavailable.
    patternClasses: NotRequired[list[SalesPatternCount]]


SalesCoverageResponseDataScope = TypedDict(
    "SalesCoverageResponseDataScope",
    {
        "game": Game,
        "canonicalItemId": str,
        "markets": list[str],
        "from": IsoDateString,
        "to": IsoDateString,
        "receivedThrough": IsoDateString,
        "resolutions": NotRequired[list[Literal["hour", "day", "week", "unknown"]]],
    },
)


class SalesCoverageResponseData(TypedDict):
    scope: SalesCoverageResponseDataScope
    coverage: list[SalesMarketCoverage]


class SalesCoverageResponse(TypedDict):
    """`GET /v2/sales/coverage`. Missing evidence is unknown, never zero."""

    success: Literal[True]
    data: SalesCoverageResponseData
    pagination: None


# History values are statistics over asks, bids or sales, never a single quote.
HistoryPriceKind: TypeAlias = Literal["ask_statistic", "bid_statistic", "sale_statistic"]


HistoryListingType: TypeAlias = Literal["SELL_OFFER", "BUY_ORDER", "SALE_HISTORY"]


# Accepted on input; the backend also normalizes `SELL`/`BUY`/`SALES`.
HistoryListingTypeInput: TypeAlias = Literal["SELL", "BUY", "SALES"] | HistoryListingType


SalesHistoryWindow: TypeAlias = Literal["24h", "7d", "30d", "90d"]


PriceHistoryInterval: TypeAlias = Literal["MINUTE_5", "MINUTE_15", "HOUR_1", "HOUR_6", "DAY_1"]


# Economic basis of combined `SALE_HISTORY`.
SaleHistoryBasis: TypeAlias = Literal["cash_venue_windows_v1"]


PriceHistoryParams = TypedDict(
    "PriceHistoryParams",
    {
        # Start of the range (Date or ISO string).
        "from": NotRequired[datetime | str],
        # End of the range (Date or ISO string).
        "to": NotRequired[datetime | str],
        # Markets to include; when set, `byMarket` returns per-market series.
        "markets": NotRequired[list[KnownMarket]],
        "listingType": NotRequired[HistoryListingTypeInput],
        "salesWindow": NotRequired[SalesHistoryWindow],
        "interval": NotRequired[PriceHistoryInterval],
        # `SALE_HISTORY` only. Not accepted by `byMarket`.
        "basis": NotRequired[SaleHistoryBasis],
    },
)


# History options of a game-scoped client, which can also convert prices.
GamePriceHistoryParams = TypedDict(
    "GamePriceHistoryParams",
    {
        # Start of the range (Date or ISO string).
        "from": NotRequired[datetime | str],
        # End of the range (Date or ISO string).
        "to": NotRequired[datetime | str],
        # Markets to include; when set, `byMarket` returns per-market series.
        "markets": NotRequired[list[KnownMarket]],
        "listingType": NotRequired[HistoryListingTypeInput],
        "salesWindow": NotRequired[SalesHistoryWindow],
        "interval": NotRequired[PriceHistoryInterval],
        # `SALE_HISTORY` only. Not accepted by `byMarket`.
        "basis": NotRequired[SaleHistoryBasis],
        # Serve prices in this currency instead of USD cents; see `PriceFx`.
        "currency": NotRequired[Currency],
    },
)


class SaleHistoryObservation(TypedDict):
    """When one venue's trailing sales window was fetched."""

    market: str
    observedAt: IsoDateString


class PriceHistoryPoint(TypedDict):
    timestamp: IsoDateString
    avgPrice: Cents | None
    medianPrice: Cents | None
    minPrice: Cents | None
    maxPrice: Cents | None
    listingCount: float | None
    totalQuantity: float | None
    volume: float | None
    bestBidCents: Cents | None
    bestAskCents: Cents | None
    spreadBps: float | None
    # Seller-net cash bid after the venue commission. Null for combined `SALE_HISTORY`.
    netBestBidCents: NotRequired[Cents | None]
    # Spread between `bestAskCents` and `netBestBidCents`. Null for combined `SALE_HISTORY`.
    netSpreadBps: NotRequired[float | None]
    # Combined `SALE_HISTORY` only: the venues contributing to this point.
    contributingMarkets: NotRequired[list[str]]
    # Combined `SALE_HISTORY` only: each contributing venue's latest snapshot in the bucket.
    observations: NotRequired[list[SaleHistoryObservation]]
    # Per-market `SELL_OFFER` only: `minPrice` in the venue's own currency and
    # minor units, before conversion and fees.
    originalPriceCents: NotRequired[float | None]
    # ISO currency of `originalPriceCents`; null exactly when it is null.
    originalCurrency: NotRequired[str | None]
    # Per-market `SELL_OFFER` or `BUY_ORDER` only. The lowest ask or highest bid
    # in the first 10-minute bucket that reported one. USD cents by default,
    # or minor units of the requested `currency`. Null when the open is unknown.
    openPrice: NotRequired[Cents | None]
    # UTC start of the 10-minute bucket for `openPrice`. Null when `openPrice` is null.
    openTime: NotRequired[IsoDateString | None]
    # Like `openPrice`, taken from the last 10-minute bucket that reported a price.
    closePrice: NotRequired[Cents | None]
    # UTC start of the 10-minute bucket for `closePrice`. Null when `closePrice` is null.
    closeTime: NotRequired[IsoDateString | None]


class SteamWalletHistory(TypedDict):
    """Steam Community Market sales in gross wallet value, never converted to cash."""

    basis: Literal["steam_wallet_gross"]
    history: list[PriceHistoryPoint]


# A range of one market's stored history left out because it is known to be
# wrong. The market contributes nothing to a point whose bucket overlaps it.
HistoryCorrection = TypedDict(
    "HistoryCorrection",
    {
        "market": str,
        # Inclusive.
        "from": IsoDateString,
        # Exclusive.
        "to": IsoDateString,
        "reason": str,
    },
)


class HistoryFx(TypedDict):
    """The rate of a converted history read, applied to every point."""

    base: Literal["USD"]
    quote: Currency
    # Units of `quote` per 1 USD.
    rate: float
    source: str
    rateTime: IsoDateString | None
    # Converted amounts are integers in this many decimal places of `quote`.
    minorUnitDigits: float
    rounding: Literal["half_up"]
    fxBasis: Literal["current"]


class PriceHistoryResponse(TypedDict):
    """`GET /v1/pricing/:marketHashName/history` (camelCase)."""

    canonicalItemId: str
    name: str
    history: list[PriceHistoryPoint]
    listingType: HistoryListingType
    priceKind: HistoryPriceKind
    salesWindow: SalesHistoryWindow | None
    # Actual returned bucket width, which may differ from the requested interval.
    effectiveInterval: Literal["10m", "1h", "1d"]
    # Combined `SALE_HISTORY` only.
    basis: NotRequired[SaleHistoryBasis]
    # Combined `SALE_HISTORY` only: an equally weighted index of venues, so
    # `medianPrice` is the median of venue medians, not of individual sales.
    statistic: NotRequired[Literal["venue_price_index"]]
    # Combined `SALE_HISTORY` only: `volume` sums each venue's latest trailing
    # window, so adding it across buckets counts sales more than once.
    volumeBasis: NotRequired[Literal["trailing_window_count"]]
    # Combined `SALE_HISTORY` only. Steam sales are never part of `history`.
    steamWallet: NotRequired[SteamWalletHistory]
    # Present only when stored history known to be wrong was left out.
    corrections: NotRequired[list[HistoryCorrection]]
    # Present only when `currency` is not USD.
    fx: NotRequired[HistoryFx]


class MarketSeries(TypedDict):
    market: str
    # `native`: the market quotes USD. `historical`: each value was converted to
    # USD at the rate when it was observed, so the series also moves with FX.
    fxBasis: Literal["historical", "native"]
    history: list[PriceHistoryPoint]
    # `SELL_OFFER` series only.
    sellBasis: NotRequired[SellBasis]
    # `BUY_ORDER` series only.
    valueKind: NotRequired[ValueKind]


class PriceHistoryByMarketResponse(TypedDict):
    """`GET /v1/pricing/:marketHashName/history/markets` (camelCase)."""

    canonicalItemId: str
    name: str
    series: list[MarketSeries]
    listingType: HistoryListingType
    priceKind: HistoryPriceKind
    salesWindow: SalesHistoryWindow | None
    # Actual returned bucket width, which may differ from the requested interval.
    effectiveInterval: Literal["10m", "1h", "1d"]
    # Present only when stored history known to be wrong was left out.
    corrections: NotRequired[list[HistoryCorrection]]
    # Present only when `currency` is not USD.
    fx: NotRequired[HistoryFx]


PriceHistoryBatchParams = TypedDict(
    "PriceHistoryBatchParams",
    {
        # 1 to 100 items of the game, each an exact market hash name, a slug or a
        # canonical item id. A repeated entry is read once.
        "items": list[str],
        # Start of the range (Date or ISO string).
        "from": NotRequired[datetime | str],
        # End of the range (Date or ISO string).
        "to": NotRequired[datetime | str],
        "interval": NotRequired[PriceHistoryInterval],
        "listingType": NotRequired[HistoryListingTypeInput],
        "salesWindow": NotRequired[SalesHistoryWindow],
        # `SALE_HISTORY` only.
        "basis": NotRequired[SaleHistoryBasis],
        # Serve prices in this currency instead of USD cents; see `PriceFx`.
        "currency": NotRequired[Currency],
    },
)


class PriceHistoryBatchError(TypedDict):
    """An entry of a history batch that did not resolve to one item."""

    # `ambiguous`: two items share the name or slug; use the canonical item id.
    error: Literal["not_found", "ambiguous"]
    # The status a single history read of the entry returns.
    status: Literal[404, 409]
    message: str


# `POST /v2/pricing/history/batch`.
PriceHistoryBatchResponse = TypedDict(
    "PriceHistoryBatchResponse",
    {
        "listingType": HistoryListingType,
        "priceKind": HistoryPriceKind,
        "salesWindow": NotRequired[SalesHistoryWindow | None],
        "effectiveInterval": Literal["10m", "1h", "1d"],
        "from": IsoDateString,
        "to": IsoDateString,
        # Each resolved entry, keyed exactly as sent.
        "items": dict[str, PriceHistoryResponse],
        # Each entry that did not resolve, keyed exactly as sent.
        "errors": dict[str, PriceHistoryBatchError],
        # Present only when `currency` is not USD.
        "fx": NotRequired[HistoryFx],
    },
)


# How well the fees on one side of the trade are known. With `unknown`, an ask's `appliedFeeBps` is null and a bid assumes a default commission.
FeeStatus: TypeAlias = Literal["complete", "partial", "unknown"]


class NbboParams(TypedDict):
    # Canonical item id. Provide this or `marketHashName`.
    id: NotRequired[str]
    # Market hash name.
    marketHashName: NotRequired[str]
    markets: NotRequired[list[KnownMarket]]


class GameNbboParams(TypedDict):
    """NBBO options of a game-scoped client, which can also convert prices."""

    # Canonical item id. Provide this or `marketHashName`.
    id: NotRequired[str]
    # Market hash name.
    marketHashName: NotRequired[str]
    markets: NotRequired[list[KnownMarket]]
    # Serve prices in this currency instead of USD cents; see `PriceFx`.
    currency: NotRequired[Currency]


class ExecutionAdjustedBestPrice(TypedDict):
    """Fee-aware, executability-ranked best price for one side. Ask `price` is the total a buyer pays; bid `price` is the net a seller receives after fees."""

    market: str
    price: Cents
    rawPrice: Cents
    # `rawPrice` in minor units of `originalCurrency`, before conversion and fees. Null when the market reports USD without a native amount.
    originalPriceCents: NotRequired[float | None]
    originalCurrency: NotRequired[str | None]
    # Null on an ask when `feeStatus` is `unknown`.
    appliedFeeBps: float | None
    # Null rather than zero when the market is not in the fee model.
    withdrawalFlatUsdCents: NotRequired[Cents | None]
    feeStatus: NotRequired[FeeStatus]
    feeModelVersion: NotRequired[str]
    executability: float
    updatedAt: IsoDateString
    isStale: bool
    reasons: list[str]
    priceKind: NotRequired[QuotePriceKind]
    # True only for an ask you can buy at now. Always false on a bid.
    purchasable: NotRequired[bool]
    # The last instant a fresh read would still serve this quote. An upper bound: a newer quote can replace it sooner.
    validUntil: NotRequired[IsoDateString]


class ExecutionAdjustedNbbo(TypedDict):
    """Execution-adjusted NBBO block: fee-aware best bid/ask re-ranked by executability."""

    bestAsk: ExecutionAdjustedBestPrice | None
    bestBid: ExecutionAdjustedBestPrice | None
    spreadBps: float | None
    locked: bool
    crossed: bool
    executableConfidence: float
    reasons: list[str]
    feeModelVersion: str
    calculatedAt: IsoDateString


# Why the Rust Item Store price does or does not cap the market.
NbboStoreReason: TypeAlias = Literal["in_store_marketable", "left_store", "account_bound", "availability_unknown"]


class NbboStore(TypedDict):
    """The Rust Item Store's fixed price beside the market."""

    # Buyer-paid store price. Null for an account-bound item, which never trades.
    priceUsdCents: Cents | None
    # Whether the store sells it now, from an observation at most two hours old. Null when unknown.
    inStoreNow: bool | None
    # Whether the store price caps the market. True only while the item is on sale.
    isCeiling: bool
    # Best ask against the store price, buyer-paid on both sides. Negative when the market is cheaper. Null when the item is not in the store now or either price is missing.
    marketVsStoreBps: float | None
    reason: NbboStoreReason


class NbboResponse(TypedDict):
    """`GET /v1/nbbo` (camelCase)."""

    marketHashName: str
    canonicalItemId: str
    bestAsk: NbboBestPrice | None
    bestBid: NbboBestPrice | None
    spreadBps: float | None
    # Rust only: absent for CS2, null for an item the store has never offered.
    store: NotRequired[NbboStore | None]
    marketCount: float
    freshMarketCount: float
    locked: bool
    crossed: bool
    confidence: float
    calculatedAt: IsoDateString
    # Execution-adjusted "real best market"; null when no quotes.
    executionAdjusted: ExecutionAdjustedNbbo | None
    # Present only when `currency` is not USD.
    fx: NotRequired[PriceFx]


class NbboDepthParams(TypedDict):
    # Canonical item id. Provide this or `marketHashName`.
    id: NotRequired[str]
    # Market hash name.
    marketHashName: NotRequired[str]
    markets: NotRequired[list[KnownMarket]]
    # Aggregated depth levels per side (1–50, default 10).
    depth: NotRequired[float]


class NbboDepthQuote(TypedDict):
    market: str
    level: float
    price: Cents
    # Source price in minor units of `originalCurrency`, before conversion. Null when the market reports USD without a native amount.
    originalPriceCents: NotRequired[float | None]
    originalCurrency: NotRequired[str | None]
    quantity: float
    ordersCount: float
    updatedAt: IsoDateString
    isStale: bool
    priceKind: NotRequired[QuotePriceKind]
    # True only for an ask level you can buy at now. Always false on a bid.
    purchasable: NotRequired[bool]
    valueKind: NotRequired[ValueKind]


class NbboDepthLevel(TypedDict):
    rank: float
    price: Cents
    quantity: float
    ordersCount: float
    marketCount: float
    cumulativeQuantity: float
    updatedAt: IsoDateString
    isStale: bool
    quotes: list[NbboDepthQuote]


class NbboDepthResponse(TypedDict):
    """`GET /v1/nbbo/depth` (camelCase)."""

    marketHashName: str
    canonicalItemId: str
    depth: float
    marketCount: float
    asks: list[NbboDepthLevel]
    bids: list[NbboDepthLevel]
    spreadBps: float | None
    locked: bool
    crossed: bool
    calculatedAt: IsoDateString


class AggregationsParams(TypedDict):
    # Canonical item ids (1–100). Provide this or `AggregationsParams.marketHashNames`.
    ids: NotRequired[list[str]]
    # Market hash names (1–100). Provide this or `AggregationsParams.ids`.
    marketHashNames: NotRequired[list[str]]
    markets: NotRequired[list[KnownMarket]]


class MarketMinPrice(TypedDict):
    """Per-market minimum sell price."""

    marketName: str
    offers: float
    price: Cents
    updatedAt: IsoDateString
    isStale: NotRequired[bool]
    ingestedAt: NotRequired[IsoDateString]
    ingestLatencyMs: NotRequired[float]
    priceKind: NotRequired[Literal["ask"]]
    # True only when you can buy at this price now.
    purchasable: NotRequired[bool]


class ItemMinPrices(TypedDict):
    canonicalItemId: str
    marketHashName: str
    prices: list[MarketMinPrice]


class MinPricesResponse(TypedDict):
    """`GET /v1/aggregations/min-prices`."""

    items: list[ItemMinPrices]


class MarketMaxOrder(TypedDict):
    """Per-market maximum buy order."""

    marketName: str
    offers: float
    price: Cents
    updatedAt: IsoDateString
    isStale: bool
    totalQuantity: NotRequired[float]
    ingestedAt: NotRequired[IsoDateString]
    ingestLatencyMs: NotRequired[float]
    valueKind: NotRequired[ValueKind]
    priceKind: NotRequired[Literal["bid"]]
    purchasable: NotRequired[Literal[False]]


class ItemMaxOrders(TypedDict):
    canonicalItemId: str
    marketHashName: str
    orders: list[MarketMaxOrder]


class MaxOrdersResponse(TypedDict):
    """`GET /v1/aggregations/max-orders`."""

    items: list[ItemMaxOrders]


class ItemSearchParams(TypedDict):
    # Case-insensitive contains match on item name.
    search: NotRequired[str]
    markets: NotRequired[list[KnownMarket]]
    # 1-based page number (default 1).
    page: NotRequired[float]
    # Items per page (1–100, default 10).
    perPage: NotRequired[float]


class ItemPriceListResponse(TypedDict):
    """`GET /v1/items` — paginated (camelCase)."""

    data: list[CurrentPriceResponse]
    pagination: PaginationMeta


class AllItemsLatestPrice(TypedDict):
    market: str
    effectiveUsdCents: Cents
    fetchedAt: IsoDateString
    originalCurrency: str
    # Present, and false, only when the ask cannot be bought now.
    purchasable: NotRequired[Literal[False]]


class AllItemsPriceAggregates(TypedDict):
    minPrice: Cents | None
    maxPrice: Cents | None
    avgPrice: Cents | None
    medianPrice: Cents | None
    stdDev: float | None
    updatedAt: IsoDateString


class AllItemsItem(TypedDict):
    id: str
    name: str
    latestPrices: list[AllItemsLatestPrice]
    priceAggregates: AllItemsPriceAggregates | None


# `GET /v1/items/all` — a plain array (camelCase).
AllItemsResponse: TypeAlias = list[AllItemsItem]


MarketHealthStatus: TypeAlias = Literal["healthy", "degraded", "stale"]


class MarketFreshness(TypedDict):
    market: str
    game: Game
    delaySeconds: float
    lastUpdate: IsoDateString
    status: MarketHealthStatus


class MarketWithoutData(TypedDict):
    """A market the game should have that sent no data in the last 30 days."""

    market: str
    game: Game


class FreshnessResponse(TypedDict):
    """`GET /v1/status/freshness`."""

    # CS2 entries first, then Rust, each ordered by `delaySeconds` ascending.
    markets: list[MarketFreshness]
    marketsWithoutData: list[MarketWithoutData]
    # Counts each entry of `marketsWithoutData` as stale.
    overallStatus: MarketHealthStatus
    checkedAt: IsoDateString


class MarketLatency(TypedDict):
    market: str
    avgLatencyMs: float
    p95LatencyMs: float
    p99LatencyMs: float
    fetchCount: float
    errorRate: float
    sloBreachRate: float


class MarketLatencyResponse(TypedDict):
    """`GET /v1/status/market-latency`."""

    markets: list[MarketLatency]
    windowHours: float
    measuredAt: IsoDateString


# Sorting by spreadBps ranks opportunities by netSpreadBps after seller commission.
# Sorting by riskAdjusted ranks by riskAdjustedNetSpreadBps, with null values last.
ArbitrageSort: TypeAlias = Literal["estimatedNetCents", "spreadBps", "riskAdjusted"]


# The price series behind holdRiskBps: the item risk card's basis.
ArbitrageHoldRiskBasis: TypeAlias = Literal["steam_daily_sale_median", "cash_weekly_sale_median"]


# Why holdRiskBps is null: the item has no risk card, its card has too few
# sales for a VaR, or the cards could not be read.
ArbitrageHoldRiskReason: TypeAlias = Literal["no_card", "no_var", "unavailable"]


class ArbitrageParams(TypedDict):
    # Max opportunities to return (1–100, default 50).
    limit: NotRequired[float]
    # Minimum spread after estimated seller commission, in basis points (default 200).
    minSpreadBps: NotRequired[float]
    # Minimum verified buy-side notional in integer USD cents (default 1000).
    # Positive values require verified capacity; 0 also includes indicative price pairs.
    minNotionalCents: NotRequired[float]
    minNotional: NotRequired[float]
    sort: NotRequired[ArbitrageSort]
    # Minimum riskAdjustedNetSpreadBps (-20000 to 20000). When set, opportunities
    # with a null value are left out.
    minRiskAdjustedSpreadBps: NotRequired[float]
    markets: NotRequired[list[KnownMarket]]
    # Maximum candidate items to consider (50–1000, default 500).
    candidateLimit: NotRequired[float]


class ArbitrageQuote(TypedDict):
    market: str
    price: Cents
    # Aggregate quantity reported by the market; it does not verify availability at this price.
    quoteSize: float
    # Verified observed quantity at this quote's price; null when unavailable.
    priceLevelQuantity: float | None
    updatedAt: IsoDateString
    isStale: bool
    priceKind: NotRequired[QuotePriceKind]
    # True only for an ask you can buy at now. Always false on a bid.
    purchasable: NotRequired[bool]


class ArbitrageFreshness(TypedDict):
    buyAgeMs: float
    sellAgeMs: float


class ArbitrageOpportunity(TypedDict):
    canonicalItemId: str
    marketHashName: str
    slug: str
    imageUrl: str | None
    buy: ArbitrageQuote
    sell: ArbitrageQuote
    # Gross spread relative to the buy price, in basis points, before seller fees.
    spreadBps: float
    # Gross per-unit sell price minus buy price, before seller fees.
    spreadCents: Cents
    # Spread after estimated seller commission, relative to the buy price, in basis points.
    netSpreadBps: float
    # Estimated per-unit proceeds after seller commission minus the buy price; excludes withdrawal and transfer costs.
    estimatedNetCents: Cents
    # Estimated seller commission applied to the sell quote, in basis points.
    sellerFeeBps: float
    # Version identifier of the estimated fee model.
    feeModelVersion: str
    # Whether the seller commission uses an assumed default rate.
    assumedFees: NotRequired[bool]
    # Matched capacity at the displayed buy and sell prices; null when either leg is unverified.
    maxTradableQuantity: float | None
    # Buy-side notional for verified capacity in USD cents; null when unknown.
    estimatedNotionalCents: Cents | None
    # Days the bought item is held before it can be sent to the sell market; 0 means no hold.
    holdDays: NotRequired[float]
    # The item's 95% 7-day historical value at risk, in basis points, floored at 0.
    # 0 when holdDays is 0; null when unknown (see holdRiskReason).
    holdRiskBps: NotRequired[float | None]
    # Null when the item has no risk card or the cards could not be read.
    holdRiskBasis: NotRequired[ArbitrageHoldRiskBasis | None]
    # Null when holdRiskBps is set.
    holdRiskReason: NotRequired[ArbitrageHoldRiskReason | None]
    # netSpreadBps minus holdRiskBps; can be negative. Null when holdRiskBps is null.
    riskAdjustedNetSpreadBps: NotRequired[float | None]
    feeNotes: str
    freshness: ArbitrageFreshness
    calculatedAt: IsoDateString


class ArbitrageHoldRiskModel(TypedDict):
    """How holdRiskBps is measured for every opportunity in a response."""

    method: Literal["historical_var"]
    # VaR confidence level, such as 0.95.
    confidence: float
    # VaR horizon in days.
    horizonDays: float
    description: str


class ArbitrageOpportunitiesResponse(TypedDict):
    """`GET /v1/arbitrage/opportunities` (camelCase)."""

    opportunities: list[ArbitrageOpportunity]
    totalCandidates: float
    holdRiskModel: NotRequired[ArbitrageHoldRiskModel]
    calculatedAt: IsoDateString


class RecommendationParams(TypedDict):
    markets: NotRequired[list[KnownMarket]]


class RecommendationResponse(TypedDict):
    """`GET /v1/recommendations/:marketHashName`."""

    canonicalItemId: str
    marketHashName: str
    suggestedPrice: Cents | None
    # `suggestedPrice` is a model estimate, not a quote from any market.
    suggestedPriceKind: NotRequired[Literal["estimate"]]
    strategy: str
    confidence: float
    liquidityScore: float
    unstableReasons: list[str]
    bestAsk: BestPrice | None
    bestBid: BestPrice | None
    spreadBps: float | None
    marketCount: float
    freshMarketCount: float
    listingCount: float
    buyOrderCount: float
    totalBidQuantity: float
    calculatedAt: IsoDateString


class MarketAnalyticsParams(TypedDict):
    markets: NotRequired[list[KnownMarket]]
    # Historical analytics window in hours (1–168, default 24).
    windowHours: NotRequired[float]


class MarketAnalyticsPoint(TypedDict):
    """Per-market analytics row."""

    market: str
    currentAsk: Cents | None
    currentBid: Cents | None
    spreadBps: float | None
    askIsStale: bool | None
    bidIsStale: bool | None
    currentListingCount: float | None
    currentBuyOrderCount: float | None
    currentBidQuantity: float | None
    sellAvgPrice: Cents | None
    sellMinPrice: Cents | None
    sellMaxPrice: Cents | None
    sellAvgListingCount: float | None
    buyAvgPrice: Cents | None
    buyMaxPrice: Cents | None
    buyAvgOrderCount: float | None
    buyAvgTotalQuantity: float | None
    # True only when you can buy at `currentAsk` now.
    askPurchasable: NotRequired[bool | None]
    # Basis of `sellAvgPrice` and `sellMaxPrice`.
    sellBasis: NotRequired[SellBasis]
    # Settlement kind of this market's bids: `currentBid`, `buyAvgPrice` and `buyMaxPrice`.
    valueKind: NotRequired[ValueKind]


class MarketAnalyticsResponse(TypedDict):
    """`GET /v1/market-analytics/:marketHashName`."""

    canonicalItemId: str
    marketHashName: str
    windowHours: float
    markets: list[MarketAnalyticsPoint]
    calculatedAt: IsoDateString


# `phase` and `seed` select DMarket bids that require a Doppler phase or paint
# seed. BUFF163 prices each Doppler and Gamma Doppler phase as its own item, so
# on BUFF163 `phase` buckets are on the phase-named item, such as
# `★ Karambit | Doppler (Factory New) - Phase 2`, not on the base item.
AttributeType: TypeAlias = Literal["float", "fade", "tag", "phase", "seed"]


AttributeAvgAskBasis: TypeAlias = Literal["listing_mean", "lowest_ask", "mixed"]


AttributeGranularity: TypeAlias = Literal["10m", "1h", "1d"]


class AttributeRangeDimension(TypedDict):
    min: float
    max: float
    minInclusive: bool
    maxInclusive: bool


class AttributeBucketDimensions(TypedDict):
    # The required phase or source tag variant, when constrained.
    variant: str | None
    float: AttributeRangeDimension | None
    fade: AttributeRangeDimension | None
    pattern: float | None
    finishCatalog: float | None
    # The required exact paint seed, when constrained.
    paintSeed: float | None
    charmTemplate: float | None
    stickerScrape: float | None
    sourceTagId: float | None
    sourceTagName: str | None
    nameTag: str | None


class AttributePriceBucket(TypedDict):
    bucketId: str
    bucketKey: str
    sourceBucketId: str
    bucketType: Literal["attribute"]
    attributeType: AttributeType
    attributeTypes: list[AttributeType]
    sourceItemId: str
    dimensions: AttributeBucketDimensions
    askCents: Cents | None
    avgAskCents: Cents | None
    medianAskCents: Cents | None
    bidCents: Cents | None
    askListingCount: float | None
    # For DMarket, the orders tied at the best price for these dimensions. Null when unknown.
    bidOrderCount: float | None
    sourceUpdatedAt: IsoDateString
    collectedAt: IsoDateString
    # True when `sourceUpdatedAt` is more than 30 minutes old.
    isStale: bool


class AttributePriceItem(TypedDict):
    canonicalItemId: str
    marketHashName: str
    market: str
    buckets: list[AttributePriceBucket]


class AttributeHistoryPoint(TypedDict):
    bucketStart: IsoDateString
    openAskCents: Cents | None
    highAskCents: Cents | None
    lowAskCents: Cents | None
    closeAskCents: Cents | None
    avgAskCents: Cents | None
    # `listing_mean`: every observation had a listing mean. `lowest_ask`: none did. `mixed`: some did. Null when `avgAskCents` is null.
    avgAskBasis: AttributeAvgAskBasis | None
    closeBidCents: Cents | None
    askListingCount: float | None
    bidOrderCount: float | None
    firstObservedAt: IsoDateString
    lastObservedAt: IsoDateString


class AttributeHistoryBucket(TypedDict):
    bucketId: str
    bucketKey: str
    sourceBucketId: str
    bucketType: Literal["attribute"]
    attributeType: AttributeType
    attributeTypes: list[AttributeType]
    sourceItemId: str
    dimensions: AttributeBucketDimensions
    points: list[AttributeHistoryPoint]


class AttributeHistoryItem(TypedDict):
    canonicalItemId: str
    marketHashName: str
    market: str
    buckets: list[AttributeHistoryBucket]


class AttributeLatestParams(TypedDict):
    canonicalItemId: NotRequired[str]
    marketHashName: NotRequired[str]
    # DMarket bids that require a phase or paint seed are returned only when
    # every dimension they require is listed, e.g. `["phase", "seed", "float"]`.
    attributes: NotRequired[list[AttributeType]]
    # Max attribute buckets to return (1–1000).
    limit: NotRequired[float]
    # Opaque pagination cursor from a previous `nextCursor`.
    cursor: NotRequired[str]
    # Supported markets to include.
    markets: NotRequired[list[KnownMarket]]


class AttributeLatestResponse(TypedDict):
    bucketSchemaVersion: Literal[1]
    markets: list[str]
    currency: Literal["USD"]
    asOf: IsoDateString
    items: list[AttributePriceItem]
    nextCursor: str | None
    sourceGaps: list[str]


AttributeHistoryParams = TypedDict(
    "AttributeHistoryParams",
    {
        "canonicalItemId": NotRequired[str],
        "marketHashName": NotRequired[str],
        "bucketId": NotRequired[str],
        "bucketIds": NotRequired[list[str]],
        "attributes": NotRequired[list[AttributeType]],
        "from": NotRequired[datetime | str],
        "to": NotRequired[datetime | str],
        "granularity": NotRequired[AttributeGranularity],
        # Max history points across all buckets (1–10000).
        "limit": NotRequired[float],
        "markets": NotRequired[list[KnownMarket]],
    },
)


class AttributeHistoryResponse(TypedDict):
    bucketSchemaVersion: Literal[1]
    markets: list[str]
    currency: Literal["USD"]
    granularity: AttributeGranularity
    items: list[AttributeHistoryItem]
    sourceGaps: list[str]


class Buff163LatestParams(TypedDict):
    canonicalItemId: NotRequired[str]
    # Phase buckets are on the phase-named item, e.g. `★ Karambit | Doppler (Factory New) - Phase 2`.
    marketHashName: NotRequired[str]
    attributes: NotRequired[list[AttributeType]]
    limit: NotRequired[float]
    cursor: NotRequired[str]


CnyFen: TypeAlias = int


class Buff163AttributePriceBucket(TypedDict):
    bucketId: str
    bucketKey: str
    sourceBucketId: str
    bucketType: Literal["attribute"]
    attributeType: AttributeType
    attributeTypes: list[AttributeType]
    # BUFF's goods_id for the item, the id in `buff.163.com/goods/<goods_id>`.
    sourceItemId: str
    dimensions: AttributeBucketDimensions
    askCents: Cents | None
    # Mean of BUFF's 10 lowest asks, or all asks if fewer are listed, in USD cents. Null without a valid mean on the latest listed ask.
    avgAskCents: Cents | None
    medianAskCents: Cents | None
    bidCents: Cents | None
    askListingCount: float | None
    # BUFF's buy order count for the bucket, across all prices. Null when unknown.
    bidOrderCount: float | None
    sourceUpdatedAt: IsoDateString
    collectedAt: IsoDateString
    # True when `sourceUpdatedAt` is more than 30 minutes old.
    isStale: bool
    # `askCents` as BUFF quoted it, in CNY fen (1/100 yuan), before conversion. Null when none was recorded.
    askOriginalPriceCents: float | None
    # The same reading as `avgAskCents` in integer CNY fen before conversion. Null for USD-only readings or when there is no mean.
    avgAskOriginalPriceCents: CnyFen | None
    # `bidCents` as BUFF quoted it, in CNY fen, before conversion. Null when none was recorded.
    bidOriginalPriceCents: float | None
    # `CNY` when BUFF recorded an original ask, mean or bid. Otherwise null.
    originalCurrency: str | None


class Buff163ItemSummary(TypedDict):
    """BUFF's row for the whole exterior, without a tag, float or fade range. A Doppler phase item uses its phase tag row."""

    # BUFF's goods_id for the item.
    sourceItemId: str
    # Lowest ask over the whole exterior, with no fees added or removed. Null when nothing is listed.
    askCents: Cents | None
    # `askCents` as BUFF quoted it, in CNY fen.
    askOriginalPriceCents: float | None
    # Best buy order over the whole exterior. Null when there is none.
    bidCents: Cents | None
    # `bidCents` as BUFF quoted it, in CNY fen.
    bidOriginalPriceCents: float | None
    # Currency of the original prices, `CNY` for BUFF163. Null exactly when both original prices are null.
    originalCurrency: str | None
    # BUFF's listing count for the whole exterior. 0 when nothing is listed, null when unknown.
    askListingCount: float | None
    # BUFF's buy order count for the whole exterior, across all prices. 0 when there is none, null when unknown.
    bidOrderCount: float | None
    # Start of the 10-minute bucket of the newest observation of either side.
    sourceUpdatedAt: IsoDateString
    # True when `sourceUpdatedAt` is more than 30 minutes old.
    isStale: bool


class Buff163AttributePriceItem(TypedDict):
    canonicalItemId: str
    marketHashName: str
    market: str
    buckets: list[Buff163AttributePriceBucket]
    # Null when BUFF reported no whole-exterior row in the last 24 hours.
    summary: Buff163ItemSummary | None


class Buff163AttributeLatestResponse(TypedDict):
    bucketSchemaVersion: Literal[1]
    market: Literal["buff163"]
    currency: Literal["USD"]
    asOf: IsoDateString
    items: list[Buff163AttributePriceItem]
    nextCursor: str | None
    sourceGaps: list[str]


class Buff163LatestAllParams(TypedDict):
    # The `ETag` of a snapshot you hold. An unchanged snapshot returns null.
    ifNoneMatch: NotRequired[str]


Buff163HistoryParams = TypedDict(
    "Buff163HistoryParams",
    {
        "canonicalItemId": NotRequired[str],
        # Phase buckets are on the phase-named item, e.g. `★ Karambit | Doppler (Factory New) - Phase 2`.
        "marketHashName": NotRequired[str],
        "bucketId": NotRequired[str],
        "bucketIds": NotRequired[list[str]],
        "attributes": NotRequired[list[AttributeType]],
        "from": NotRequired[datetime | str],
        "to": NotRequired[datetime | str],
        "granularity": NotRequired[AttributeGranularity],
        "limit": NotRequired[float],
    },
)


class Buff163AttributeHistoryResponse(TypedDict):
    bucketSchemaVersion: Literal[1]
    market: Literal["buff163"]
    currency: Literal["USD"]
    granularity: AttributeGranularity
    items: list[AttributeHistoryItem]
    sourceGaps: list[str]


FloatPremiumMarket: TypeAlias = Literal["dmarket_sell_listing"]


FloatPremiumConfidence: TypeAlias = Literal["high", "medium"]


FloatPremiumBandReason: TypeAlias = Literal["too_few_comparables", "spread_too_wide"]


FloatPremiumEstimateReason: TypeAlias = Literal["float_out_of_range", "no_curve", "no_base"] | FloatPremiumBandReason


class FloatPremiumBandsParams(TypedDict):
    marketHashName: str
    phase: NotRequired[str]


class FloatPremiumEstimateParams(TypedDict):
    marketHashName: str
    phase: NotRequired[str]
    float: float
    # Defaults to `dmarket_sell_listing`.
    market: NotRequired[FloatPremiumMarket]


class FloatBand(TypedDict):
    kind: Literal["float_bin", "percentile"]
    fromFloat: float
    toFloat: float


class AttributePremiumPremiumRangeCents(TypedDict):
    low: Cents
    high: Cents


class AttributePremiumComponents(TypedDict):
    attribute: Literal["float"]
    premiumCents: Cents


class AttributePremium(TypedDict):
    market: FloatPremiumMarket
    # The item's 14-day median sale on this market.
    baseValueCents: Cents
    # Negative when the band trades at a discount.
    attributePremiumCents: Cents
    premiumMultiplier: float
    # The 25th to 75th percentile of comparable sales, expressed as premium cents.
    premiumRangeCents: AttributePremiumPremiumRangeCents
    premiumConfidence: FloatPremiumConfidence
    comparableSaleCount: float
    comparableWindowDays: float
    floatBand: FloatBand
    components: list[AttributePremiumComponents]
    modelVersion: str
    fittedAt: IsoDateString


class FloatPremiumEstimateResponse(TypedDict):
    marketHashName: str
    phase: str
    float: float
    market: FloatPremiumMarket
    premium: AttributePremium | None
    reason: FloatPremiumEstimateReason | None


class FloatPremiumBandRow(TypedDict):
    kind: Literal["float_bin", "percentile"]
    fromFloat: float
    toFloat: float
    comparableSaleCount: float
    premiumMultiplier: float | None
    premiumConfidence: FloatPremiumConfidence | None
    reason: FloatPremiumBandReason | None


class FloatPremiumMarketBands(TypedDict):
    market: FloatPremiumMarket
    # Null when there are too few sales to calculate the 14-day median.
    baseValueCents: Cents | None
    itemSaleCount: float
    comparableWindowDays: float
    modelVersion: str
    fittedAt: IsoDateString
    bands: list[FloatPremiumBandRow]


class FloatPremiumBandsResponse(TypedDict):
    marketHashName: str
    phase: str
    markets: list[FloatPremiumMarketBands]


DopplerPhase: TypeAlias = Literal["Phase 1", "Phase 2", "Phase 3", "Phase 4", "Ruby", "Sapphire", "Black Pearl", "Emerald"]


class CopyInput(TypedDict):
    # The CS2 item's exact market hash name, slug or canonical item id, tried in that order.
    item: str
    # Unrounded, inside the item's wear and the skin's float range.
    float: NotRequired[float | None]
    # An integer from 0 to 1000.
    paintSeed: NotRequired[float | None]
    # Without it a Doppler or Gamma Doppler is priced as any phase.
    phase: NotRequired[DopplerPhase | None]
    # Your own id for the copy, returned with its result. Up to 128 characters.
    reference: NotRequired[str | None]


class InventoryQuote(TypedDict):
    market: str
    priceCents: Cents
    # Seconds since the quote was last confirmed.
    ageSeconds: float


class InventoryNetBid(TypedDict):
    """A bid after the market's seller commission and withdrawal fee."""

    market: str
    payout: ValueKind
    # Gross.
    bidCents: Cents
    commissionBps: float
    withdrawalCents: Cents
    # `bidCents - netCents`.
    feeCents: Cents
    # `partial` leaves out tiers or a payout fee; `unknown` stands in a 7% default.
    feeStatus: Literal["complete", "partial", "unknown"]
    # What the seller receives.
    netCents: Cents
    ageSeconds: float


class InventorySaleMedian(TypedDict):
    # The venues' 7-day cash sale medians, weighted by their sale counts.
    priceCents: Cents
    saleCount: float


class InventoryPremiumPremiumRangeCents(TypedDict):
    low: Cents
    high: Cents


class InventoryPremium(TypedDict):
    # The base price in cents times `premiumMultiplier - 1`. Negative for a discount.
    attributePremiumCents: Cents
    premiumMultiplier: float
    # The 25th to 75th percentile of comparable sales, as premium cents.
    premiumRangeCents: InventoryPremiumPremiumRangeCents
    comparableSaleCount: float


# `dmarket_sell_listing` is DMarket sold listings only; `dmarket_csfloat_sell_listing` adds CSFloat's.
SeedPremiumSource: TypeAlias = Literal["dmarket_sell_listing", "dmarket_csfloat_sell_listing"]


class SeedInventoryPremiumPremiumRangeCents(TypedDict):
    low: Cents
    high: Cents


class SeedInventoryPremium(TypedDict):
    # The base price in cents times `premiumMultiplier - 1`. Negative for a discount.
    attributePremiumCents: Cents
    premiumMultiplier: float
    # The 25th to 75th percentile of comparable sales, as premium cents.
    premiumRangeCents: SeedInventoryPremiumPremiumRangeCents
    comparableSaleCount: float
    # The sales the seed fit read.
    source: SeedPremiumSource
    # Set when the estimate pools sales by Case Hardened or Marble Fade class.
    patternClass: NotRequired[str]


class MatchingBidConditions(TypedDict):
    """What a bid requires of the copy. Null imposes no restriction."""

    phase: DopplerPhase | None
    paintSeed: float | None
    # Inclusive.
    floatMin: float | None
    # Exclusive.
    floatMax: float | None


class BestMatchingBid(TypedDict):
    market: str
    priceCents: Cents
    # Seconds since the quote was last confirmed.
    ageSeconds: float
    # Estimated proceeds after the seller commission and withdrawal fee.
    netCents: Cents
    # Set when the API key has a fee profile.
    feeSource: NotRequired[Literal["key_profile", "published"]]
    # Every condition of the bid. All null for a bid open to any copy.
    conditions: MatchingBidConditions


# `no_fresh_bid`: no fresh bid this copy fills. `unavailable`: the bids could not be read.
BestMatchingBidReason: TypeAlias = Literal["no_fresh_bid", "unavailable"]


FloatPremiumReason: TypeAlias = Literal["no_float", "not_published", "unavailable", "float_out_of_range", "no_curve", "no_base", "too_few_comparables", "spread_too_wide"]


SeedPremiumReason: TypeAlias = Literal["no_paint_seed", "not_published", "unavailable", "no_seed_effect", "insufficient_sales", "no_base"]


class CopyPopulation(TypedDict):
    """How many copies of a skin have been seen in a copy's group, and the
    copy's float rank among them. A lower bound, not the number in existence."""

    # `phase` when the Doppler phase is known, else `pattern_class` when the seed has one, else `item`.
    group: Literal["phase", "pattern_class", "item"]
    # The phase or pattern class; null for group `item`.
    groupName: str | None
    # The seed's pattern class whatever the group. Null without a seed, a known Doppler phase or a measurement.
    patternClass: str | None
    # The N of "1 of N seen".
    seenInGroup: float
    # Copies seen of the market hash name, every group.
    seenInItem: float
    # Whether this exact copy (seed and float to 8 decimals) has been seen.
    copySeen: bool
    # 1 for the lowest float, counted among the copies seen plus this one when it was never seen. Null without a float.
    floatRank: float | None
    # How many copies `floatRank` ranks among. Null without a float.
    floatRankOf: float | None


# `not_counted`: the item is not a counted CS2 skin. `population_unavailable`: the counts could not be read.
CopyPopulationReason: TypeAlias = Literal["not_counted", "population_unavailable"]


class ValuedCopy(TypedDict):
    canonicalItemId: str
    marketHashName: str
    slug: str
    # The highest fresh bid that pays cash, gross of fees.
    bestBid: InventoryQuote | None
    # The fresh cash bid that nets the most after fees.
    cashOut: InventoryNetBid | None
    # The lowest fresh cash ask.
    bestAsk: InventoryQuote | None
    saleMedian7d: InventorySaleMedian | None
    # The plain price both premiums are relative to: the item's 14-day median DMarket sale.
    plainPriceCents: Cents | None
    float: float | None
    paintSeed: float | None
    # The highest fresh cash bid, gross, whose every float, phase and paint seed
    # condition this copy meets. A copy attribute that is unknown meets no
    # condition. Absent from responses that predate it.
    bestMatchingBid: NotRequired[BestMatchingBid | None]
    # Why `bestMatchingBid` is null; null when it is set.
    bestMatchingBidReason: NotRequired[BestMatchingBidReason | None]
    # What the float adds to, or takes from, `plainPriceCents`. It and
    # `seedPremium` are two estimates of the same copy: never add them together.
    floatPremium: InventoryPremium | None
    floatPremiumReason: FloatPremiumReason | None
    # What the seed, Fade percentage or pattern class adds to, or takes from, `plainPriceCents`.
    seedPremium: SeedInventoryPremium | None
    seedPremiumReason: SeedPremiumReason | None
    # Copies of the skin seen in this copy's group and its float rank among them. Absent from responses that predate it.
    population: NotRequired[CopyPopulation | None]
    # Why `population` is null; null when it is set.
    populationReason: NotRequired[CopyPopulationReason | None]


CopyValuationErrorCode: TypeAlias = Literal["invalid", "not_found", "ambiguous", "phase_not_found", "float_outside_wear"]


class CopyValuationError(TypedDict):
    code: CopyValuationErrorCode
    message: str


class PricedCopyResult(TypedDict):
    reference: str | None
    copy: ValuedCopy
    error: None


class FailedCopyResult(TypedDict):
    reference: str | None
    copy: None
    error: CopyValuationError


# Exactly one of `copy` and `error` is set; check `error` to tell which.
CopyValuationResult: TypeAlias = PricedCopyResult | FailedCopyResult


class CopyValuationResponse(TypedDict):
    pricedAt: IsoDateString
    # One result per copy sent, in the same order.
    results: list[CopyValuationResult]


SeedPremiumPooling: TypeAlias = Literal["seed", "fade_percentage", "pattern_class"]


SeedPremiumStatus: TypeAlias = Literal["published", "no_seed_effect", "insufficient_sales"]


class SeedPremiumVenue(TypedDict):
    copies: float
    sales: float


class SeedPremiumVenues(TypedDict):
    """A copy sold on both markets counts once on each."""

    dmarket: SeedPremiumVenue
    csfloat: SeedPremiumVenue


FadeRange = TypedDict(
    "FadeRange",
    {
        # Inclusive lower percentage.
        "from": float,
        # Exclusive upper percentage, except at 100.
        "to": float,
    },
)


class SeedPremiumRange(TypedDict):
    low: float
    high: float


class SeedPremiumRow(TypedDict):
    fadeRange: FadeRange | None
    patternClass: NotRequired[str]
    premium: bool
    range: SeedPremiumRange | None
    copies: float
    sales: float
    newestSaleAt: IsoDateString


class SeedPremiumUnit(TypedDict):
    fadeRange: FadeRange | None
    patternClass: NotRequired[str]
    premium: bool
    range: SeedPremiumRange | None
    copies: float
    sales: float
    newestSaleAt: IsoDateString
    # Null for a Fade bucket or pattern class. A class also has a null `fadeRange`.
    seed: float | None
    # All seeds in the class at fit time, including those without sales.
    memberSeeds: NotRequired[list[float]]
    venues: NotRequired[SeedPremiumVenues]
    # Null along with `range` for too few copies or a class that failed its own test.
    premiumMultiplier: float | None


class SeedPremiumHeader(TypedDict):
    finish: str
    phase: str
    pooling: SeedPremiumPooling
    source: SeedPremiumSource
    revision: str
    fittedAt: IsoDateString
    windowFrom: IsoDateString
    methodVersion: float
    status: SeedPremiumStatus


class SeedPremiumFinishResponseHeldOut(TypedDict):
    cutoffAt: IsoDateString
    fitCopies: float
    testCopies: float
    premiumUnits: float
    testedPremiumUnits: float
    premiumTestCopies: float
    premiumTestMultiplier: float | None
    otherTestMultiplier: float | None
    lift: float | None
    pValue: float | None
    rankCorrelation: float | None
    rankUnits: float
    passed: bool


class SeedPremiumFinishResponse(TypedDict):
    """`GET /v2/public/seed-premium`."""

    finish: str
    phase: str
    pooling: SeedPremiumPooling
    source: SeedPremiumSource
    revision: str
    fittedAt: IsoDateString
    windowFrom: IsoDateString
    methodVersion: float
    status: SeedPremiumStatus
    copies: float
    sales: float
    venues: SeedPremiumVenues
    newestSaleAt: IsoDateString | None
    heldOut: SeedPremiumFinishResponseHeldOut
    # One row per seed, Fade bucket or pattern class with sales. Empty for unpublished finishes.
    seeds: list[SeedPremiumUnit]


class SeedPremiumSeedResponse(TypedDict):
    """`GET /v2/public/seed-premium/{seed}` for one finish."""

    finish: str
    phase: str
    pooling: SeedPremiumPooling
    source: SeedPremiumSource
    revision: str
    fittedAt: IsoDateString
    windowFrom: IsoDateString
    methodVersion: float
    status: SeedPremiumStatus
    finishStatus: SeedPremiumStatus
    seed: float
    # Null for an unpublished finish or a seed or pool without sales.
    result: SeedPremiumUnit | None


class SeedLookupFinish(TypedDict):
    fadeRange: FadeRange | None
    patternClass: NotRequired[str]
    premium: bool
    range: SeedPremiumRange | None
    copies: float
    sales: float
    newestSaleAt: IsoDateString
    finish: str
    phase: str
    pooling: SeedPremiumPooling
    premiumMultiplier: float
    liveListings: float | None


class SeedLookupResponse(TypedDict):
    """`GET /v2/public/seed-premium/seeds/{seed}` lists only finishes with an estimate."""

    seed: float
    revision: str | None
    fittedAt: IsoDateString | None
    publishedFinishes: float
    listingsCheckedAt: IsoDateString | None
    reason: Literal["seed_out_of_range", "no_published_finish", "no_premium"] | None
    premiums: list[SeedLookupFinish]
    noPremium: list[SeedLookupFinish]


class UnderpricedPattern(TypedDict):
    marketHashName: str
    market: str
    listingId: str | None
    listingUrl: str | None
    priceCents: Cents
    float: float
    paintSeed: float
    plainPriceCents: Cents
    seedLowCents: Cents
    seedHighCents: Cents
    pooling: SeedPremiumPooling
    patternClass: NotRequired[str]
    copies: float
    sales: float
    # `1 - priceCents / seedLowCents`.
    gap: float
    lastSeenAt: IsoDateString


class UnderpricedPatternsResponse(TypedDict):
    """`GET /v2/public/underpriced-patterns`."""

    builtAt: IsoDateString
    listings: list[UnderpricedPattern]


class CopyCheckSeedPremiumPremiumRangeCents(TypedDict):
    low: Cents
    high: Cents


class CopyCheckSeedPremium(TypedDict):
    # The base price in cents times `premiumMultiplier - 1`. Negative for a discount.
    attributePremiumCents: Cents
    premiumMultiplier: float
    # The 25th to 75th percentile of comparable sales, as premium cents.
    premiumRangeCents: CopyCheckSeedPremiumPremiumRangeCents
    comparableSaleCount: float
    venue: Literal["dmarket", "dmarket_csfloat"]
    windowDays: float
    patternClass: NotRequired[str]


class CopyCheckSeedFields(TypedDict):
    """Seed fields on new and saved `/v2/public/copy-checks` responses."""

    seedPremium: CopyCheckSeedPremium | None
    seedPremiumReason: str | None


LIQUIDITY_BADGES: tuple[str, ...] = (
    "EXTREMELY_LIQUID",
    "VERY_LIQUID",
    "LIQUID",
    "ILLIQUID",
    "VERY_ILLIQUID",
    "EXTREMELY_ILLIQUID",
    "UNTRADED",
    "INSUFFICIENT_DATA",
)


LiquidityBadge: TypeAlias = Literal["EXTREMELY_LIQUID", "VERY_LIQUID", "LIQUID", "ILLIQUID", "VERY_ILLIQUID", "EXTREMELY_ILLIQUID", "UNTRADED", "INSUFFICIENT_DATA"]


LIQUIDITY_CONFIDENCE: tuple[str, ...] = (
    "HIGH",
    "MEDIUM",
    "LOW",
    "CRITICAL",
)


LiquidityConfidence: TypeAlias = Literal["HIGH", "MEDIUM", "LOW", "CRITICAL"]


LiquidityCoverage: TypeAlias = Literal["full", "partial", "none"]


# What a market pays the seller: `cash` (withdrawable), `wallet` (Steam Wallet funds), `bot_rate` (credit at the venue's own rate) or `unknown`.
LiquidityPayout: TypeAlias = Literal["cash", "wallet", "bot_rate", "unknown"]


# Lowercase label form of the badge; `UNTRADED` maps to `"unknown"`, no `"moderate"` tier.
LIQUIDITY_LABELS: tuple[str, ...] = (
    "extremely_liquid",
    "very_liquid",
    "liquid",
    "illiquid",
    "very_illiquid",
    "extremely_illiquid",
    "unknown",
)


LiquidityLabel: TypeAlias = Literal["extremely_liquid", "very_liquid", "liquid", "illiquid", "very_illiquid", "extremely_illiquid", "unknown"]


SUPPORTED_LIQUIDITY_MARKETS: tuple[str, ...] = (
    "skinport",
    "marketcsgo",
    "dmarket",
    "steamcommunity",
    "csfloat",
)


SupportedLiquidityMarket: TypeAlias = Literal["skinport", "marketcsgo", "dmarket", "steamcommunity", "csfloat"]


SUPPORTED_RUST_LIQUIDITY_MARKETS: tuple[str, ...] = (
    "rusttm",
    "skinport",
)


SupportedRustLiquidityMarket: TypeAlias = Literal["rusttm", "skinport"]


LiquidityMarketForGame: TypeAlias = SupportedRustLiquidityMarket | SupportedLiquidityMarket


class LiquidityParams(TypedDict):
    # Hypothetical ask (USD cents) to estimate against; defaults to the best ask.
    askPrice: NotRequired[Cents]
    market: NotRequired[SupportedLiquidityMarket]


class LiquidityMarketMetric(TypedDict):
    """Per-market row; every metric is null when that market has no data."""

    market: str
    salesPerDay: float | None
    activeListings: float | None
    bestAskUsdCents: Cents | None
    # `bestAskUsdCents` in its source currency and minor unit, before conversion.
    originalPriceCents: float | None
    # Null exactly when `originalPriceCents` is null.
    originalCurrency: str | None
    # The ask this market's time-to-sell assumes: `askPrice`, or one cent below the best ask.
    referenceAskUsdCents: Cents | None
    medianTimeToSellHours: float | None
    p90TimeToSellHours: float | None
    # `medianTimeToSellHours` in whole minutes, rounded up, so never 0.
    medianTimeToSellMinutes: float | None
    p90TimeToSellMinutes: float | None
    salesDataAgeMinutes: float | None
    listingsDataAgeMinutes: float | None


# `observed`/`observed_zero`: a complete 24h window was verified. `partial`: the count is a lower bound.
LiquiditySalesEvidenceStatus: TypeAlias = Literal["missing", "partial", "observed_zero", "observed"]


LiquiditySalesEvidenceLimitation: TypeAlias = Literal["no_listing_title", "no_acquisition", "no_complete_acquisition", "market_scope_only", "aggregate_only", "source_cannot_prove_window", "economic_basis_mismatch", "coverage_not_exhaustive", "window_not_fresh", "window_not_covered", "rejected_rows", "truncated_response"]


class LiquidityMarketSalesEvidence(TypedDict):
    market: str
    status: LiquiditySalesEvidenceStatus
    lane: str | None
    kind: Literal["sale", "aggregate"] | None
    # A lower bound unless `status` is `observed` or `observed_zero`.
    observedCount: float | None
    observedUnit: Literal["sales", "points"] | None
    observedBasis: Literal["complete", "lower_bound"] | None
    # Verified sales in the 24h window ending `windowTo`; only for `observed` and `observed_zero`.
    salesPer24h: float | None
    windowFrom: IsoDateString | None
    windowTo: IsoDateString | None
    receivedAt: IsoDateString | None
    limitations: list[LiquiditySalesEvidenceLimitation]


class LiquiditySalesEvidence(TypedDict):
    """Verified sale counts per market, cash and Steam Wallet kept apart."""

    version: Literal["sale_evidence_v1"]
    cash: list[LiquidityMarketSalesEvidence]
    steamWallet: list[LiquidityMarketSalesEvidence]


BuyOrderEstimateMarket: TypeAlias = Literal["dmarket", "steamcommunity", "csfloat"]


# `estimate`: DMarket labels buy-order fills. `upper_bound`: Steam gives a new listing to the oldest eligible buy order, so a new order fills at most this often.
BuyOrderEstimateKind: TypeAlias = Literal["estimate", "upper_bound"]


# `calibration_failed` carries the failing cohort in `calibration`.
BuyOrderEstimateUnavailableReason: TypeAlias = Literal["no_bid", "stale_book", "unsupported_item", "unsupported_market", "no_recent_history", "source_unavailable", "not_calibrated", "calibration_failed"]


# Items grouped by `salesAtOrBelowPriceCount`.
BuyOrderCohort: TypeAlias = Literal["0", "1-2", "3-9", "10-49", "50+"]


class BuyOrderCalibration(TypedDict):
    """Out-of-time check of the item's cohort against a baseline that counts every sale."""

    cohort: BuyOrderCohort
    horizonHours: float
    samples: float
    predicted: float
    observed: float
    # `upper_bound` only: share with an hour that could hold a sale at or below the price.
    possible: NotRequired[float]
    # `predicted - observed`.
    error: float
    baselinePredicted: float
    tolerance: float
    passed: bool
    calibratedAt: IsoDateString


class BuyOrderEvidence(TypedDict):
    basis: Literal["labeled_buy_order_sales_at_or_below_price", "hourly_sales_at_or_below_price_upper_bound"]
    # Hours of sale history read, up to 168.
    windowHours: float
    salesAtOrBelowPriceCount: float


class BuyOrderFillProbability(TypedDict):
    horizonHours: Literal[1, 24]
    # 0-1; with `kind: "upper_bound"` the fill probability is at most this.
    probability: float


class AvailableBuyOrderEstimate(TypedDict):
    market: BuyOrderEstimateMarket
    available: Literal[True]
    kind: BuyOrderEstimateKind
    model: str
    # Hourly.
    calculatedAt: IsoDateString
    # When the best bid was read.
    quoteAt: IsoDateString
    bestBidCents: Cents
    bestAskCents: Cents | None
    # The order scored: one cent above the best bid.
    orderPriceCents: Cents
    evidence: BuyOrderEvidence
    fillProbability: list[BuyOrderFillProbability]
    # An upper bound is at most `MEDIUM`.
    confidence: Literal["LOW", "MEDIUM", "HIGH"]
    calibration: BuyOrderCalibration


class UnavailableBuyOrderEstimate(TypedDict):
    market: BuyOrderEstimateMarket
    available: Literal[False]
    reason: BuyOrderEstimateUnavailableReason
    calibration: NotRequired[BuyOrderCalibration]


# How likely a buy order one cent above a market's best bid is to fill, from sale history alone. Check `available` before reading the estimate.
BuyOrderEstimate: TypeAlias = AvailableBuyOrderEstimate | UnavailableBuyOrderEstimate


class LiquidityResponse(TypedDict):
    """`GET /v1/liquidity/:marketHashName` — full liquidity model for one item."""

    canonicalItemId: str
    marketHashName: str
    liquidityBadge: LiquidityBadge
    confidence: LiquidityConfidence
    coverage: LiquidityCoverage
    medianTimeToSellHours: float | None
    p90TimeToSellHours: float | None
    # `medianTimeToSellHours` in whole minutes, rounded up, so never 0.
    medianTimeToSellMinutes: float | None
    p90TimeToSellMinutes: float | None
    bestMarketToList: str | None
    # What `bestMarketToList` pays; null exactly when it is null. Steam Community Market pays Steam Wallet funds, which cannot be withdrawn.
    bestMarketToListPayout: NotRequired[LiquidityPayout | None]
    salesPerDay: float | None
    activeListings: float | None
    referenceAskUsdCents: Cents | None
    marketWideSalesPerDay: float | None
    marketWideListings: float | None
    marketsWithSales: float
    marketsWithDepth: float
    # Whole-market saturation (hours), NOT a per-listing estimate.
    marketWideMedianTimeToSellHours: float | None
    marketWideP90TimeToSellHours: float | None
    metrics: list[LiquidityMarketMetric]
    # Data-quality flags, e.g. `sales_data_stale:marketcsgo`.
    notes: list[str]
    # CS2 only, advisory, one entry per market; absent when the API has no estimates to serve.
    buyOrderEstimates: NotRequired[list[BuyOrderEstimate]]
    # Present only when a requested market has a source that can verify a 24h window; null when it could not be read in time.
    salesEvidence: NotRequired[LiquiditySalesEvidence | None]
    calculatedAt: IsoDateString


class LiquiditySummaryResponse(TypedDict):
    """`GET /v1/liquidity/summary/:marketHashName` — slim badge-only projection."""

    marketHashName: str
    liquidityBadge: LiquidityBadge
    liquidity: LiquidityLabel
    # Human time-to-sell, e.g. `"2 - 6 hours"` (`"Insufficient data"` when no estimate is available).
    estimatedSaleTime: str
    confidence: LiquidityConfidence
    # 0-100, higher sells faster; null when untraded.
    score: float | None
    bestMarketToList: str | None
    # What `bestMarketToList` pays; null exactly when it is null. Steam Community Market pays Steam Wallet funds, which cannot be withdrawn.
    bestMarketToListPayout: NotRequired[LiquidityPayout | None]
    calculatedAt: IsoDateString


class LiquidityBatchBody(TypedDict):
    """Request body for `POST /v1/liquidity/batch` (1-100 names)."""

    marketHashNames: list[str]
    market: NotRequired[SupportedLiquidityMarket]


class LiquidityBatchResponse(TypedDict):
    """`POST /v1/liquidity/batch` — up to 100 full results in one call."""

    results: list[LiquidityResponse]
    notFound: list[str]
    requested: float
    calculatedAt: IsoDateString


class LiquidityBulkFields(TypedDict):
    marketHashName: str
    liquidity: LiquidityLabel
    estimatedSaleTime: str
    liquidityBadge: LiquidityBadge
    confidence: LiquidityConfidence
    score: float | None
    bestMarketToList: str | None
    # What `bestMarketToList` pays; null exactly when it is null. Steam Community Market pays Steam Wallet funds, which cannot be withdrawn.
    bestMarketToListPayout: NotRequired[LiquidityPayout | None]


class LiquidityBulkVariant(TypedDict):
    """A Doppler or Gamma Doppler variant. `marketHashName` identifies the base item."""

    marketHashName: str
    liquidity: LiquidityLabel
    estimatedSaleTime: str
    liquidityBadge: LiquidityBadge
    confidence: LiquidityConfidence
    score: float | None
    bestMarketToList: str | None
    bestMarketToListPayout: LiquidityPayout | None
    # Full variant key in `LiquidityBulkResponse.items`.
    name: str
    displayName: str


class LiquidityBulkItem(TypedDict):
    """Bulk-map entry."""

    marketHashName: str
    liquidity: LiquidityLabel
    estimatedSaleTime: str
    liquidityBadge: LiquidityBadge
    confidence: LiquidityConfidence
    score: float | None
    bestMarketToList: str | None
    # What `bestMarketToList` pays; null exactly when it is null. Steam Community Market pays Steam Wallet funds, which cannot be withdrawn.
    bestMarketToListPayout: NotRequired[LiquidityPayout | None]
    # Available phases and gems keyed by `displayName`. May be empty.
    variants: dict[str, LiquidityBulkVariant]


class LiquidityBulkParams(TypedDict):
    # ETag from the preceding response. HTTP 304 returns null.
    ifNoneMatch: NotRequired[str]


class LiquidityBulkManifest(TypedDict):
    """`GET /v1/liquidity/items/manifest` — cheap change-probe; compare `version` before refetching."""

    # Snapshot version / ETag.
    version: str
    calculatedAt: IsoDateString
    # Recompute cadence as an ISO-8601 duration, e.g. `"PT10M"`.
    cadence: str
    markets: list[str]
    itemCount: float


class LiquidityBulkResponse(TypedDict):
    """`GET /v1/liquidity/items` — Enterprise: whole-catalog map keyed by market hash name."""

    # Snapshot version / ETag.
    version: str
    calculatedAt: IsoDateString
    # Recompute cadence as an ISO-8601 duration, e.g. `"PT10M"`.
    cadence: str
    markets: list[str]
    itemCount: float
    items: dict[str, LiquidityBulkItem]


class SchemaRarity(TypedDict):
    key: str
    name: str
    tier: float
    color: NotRequired[str]


class SchemaCollection(TypedDict):
    name: str
    image: NotRequired[str]


class SchemaContainer(TypedDict):
    name: str
    type: str
    releaseDate: NotRequired[IsoDateString]
    image: NotRequired[str]


class SchemaRegistries(TypedDict):
    rarities: list[SchemaRarity]
    collections: dict[str, SchemaCollection]
    containers: dict[str, SchemaContainer]


class SchemaVariant(TypedDict):
    marketHashName: str
    family: str
    name: str
    phase: NotRequired[float]
    image: NotRequired[str]


class SchemaItemFloatRange(TypedDict):
    min: float
    max: float


class SchemaItemVariant(TypedDict):
    base: str
    family: str
    name: str


SchemaItemImageSizes = TypedDict(
    "SchemaItemImageSizes",
    {
        "128": str,
        "256": str,
        "512": str,
    },
)


class SchemaItem(TypedDict):
    """Schema fields that do not apply to the item or game are omitted."""

    id: str
    marketHashName: str
    slug: str
    category: str
    baseName: NotRequired[str]
    weapon: NotRequired[str]
    finish: NotRequired[str]
    paintIndex: NotRequired[str]
    # Every paint index of the name, `paintIndex` first; only when there is more than one.
    paintIndexes: NotRequired[list[str]]
    rarity: NotRequired[str]
    wear: NotRequired[str]
    wears: NotRequired[list[str]]
    stattrak: NotRequired[bool]
    souvenir: NotRequired[bool]
    hasStattrak: NotRequired[bool]
    hasSouvenir: NotRequired[bool]
    stattrakOf: NotRequired[str]
    souvenirOf: NotRequired[str]
    floatRange: NotRequired[SchemaItemFloatRange]
    variants: NotRequired[list[SchemaVariant]]
    variant: NotRequired[SchemaItemVariant]
    collections: NotRequired[list[str]]
    containers: NotRequired[list[str]]
    image: NotRequired[str]
    # WebP images keyed by maximum width in pixels; never upscaled.
    imageSizes: NotRequired[SchemaItemImageSizes]
    releaseDate: NotRequired[IsoDateString]
    ids: dict[str, str]
    aliases: NotRequired[dict[str, str]]


class SchemaSnapshotResponse(TypedDict):
    rarities: list[SchemaRarity]
    collections: dict[str, SchemaCollection]
    containers: dict[str, SchemaContainer]
    schemaVersion: float
    generatedAt: IsoDateString
    itemCount: float
    items: dict[str, SchemaItem]


class SchemaItemResponse(TypedDict):
    schemaVersion: float
    item: SchemaItem
    registries: NotRequired[SchemaRegistries]


class SchemaSnapshotParams(TypedDict):
    # ETag from the preceding snapshot. HTTP 304 returns null.
    ifNoneMatch: NotRequired[str]


class SchemaChangesParams(TypedDict):
    # Schema version or ISO timestamp. Keep this value unchanged while paging.
    since: float | str | datetime
    # Opaque cursor returned by this game's previous delta page.
    cursor: NotRequired[str]
    # Items per page, from 1 to 5000.
    limit: NotRequired[float]


class SchemaChangesResponse(TypedDict):
    schemaVersion: float
    since: float
    count: float
    hasMore: bool
    nextCursor: str | None
    items: list[SchemaItem]
    registries: NotRequired[SchemaRegistries]


class PatternMeasurements(TypedDict):
    """Pattern measurements of one CS2 paint seed on a Case Hardened finish or a
    Marble Fade knife. Percentages run from 0 to 100. Each field is null for an
    unknown seed, another finish or a missing measurement, and absent from
    responses that predate them."""

    patternClass: NotRequired[PatternClass | None]
    # Blue share of the playside.
    bluePct: NotRequired[float | None]
    # Case Hardened only.
    goldPct: NotRequired[float | None]
    # Case Hardened only.
    purplePct: NotRequired[float | None]
    # Blue share of the backside.
    backsideBluePct: NotRequired[float | None]
    # Case Hardened only.
    backsideGoldPct: NotRequired[float | None]
    # Case Hardened only.
    backsidePurplePct: NotRequired[float | None]
    # Marble Fade only: shares of the playside blade tip.
    redTipPct: NotRequired[float | None]
    blueTipPct: NotRequired[float | None]
    yellowTipPct: NotRequired[float | None]
    # Version of the measurement method.
    patternMethodVersion: NotRequired[float | None]
    # CS2 depot manifest the measurement was taken from.
    patternGameBuild: NotRequired[str | None]


class CatalogItemParams(TypedDict):
    # Adds `localizedName` and `nameLocale` in this game language, e.g. `de` or `zh-CN`.
    lang: NotRequired[str]
    # Paint seed from 0 to 1000. Fills the pattern measurements on Case Hardened finishes and Marble Fade knives.
    paintSeed: NotRequired[float]


class CatalogItemPricing(TypedDict):
    # Best ask in USD cents.
    ask: NotRequired[float | None]
    # Best bid in USD cents.
    bid: NotRequired[float | None]
    midPrice: NotRequired[float | None]
    spreadBps: NotRequired[float | None]
    bestAskMarket: NotRequired[str | None]
    bestBidMarket: NotRequired[str | None]
    marketCount: float
    freshMarketCount: float
    listingCount: NotRequired[float | None]
    volume24h: NotRequired[float | None]
    changePct24h: NotRequired[float | None]
    changePct7d: NotRequired[float | None]
    sparkline24h: list[float]


class CatalogCollection(TypedDict):
    slug: str
    displayName: str


class CatalogCase(TypedDict):
    """A container that drops the item."""

    slug: str
    displayName: str
    imageUrl: NotRequired[str | None]


class CatalogItemFloatRange(TypedDict):
    min: float
    max: float


class CatalogItem(TypedDict):
    """A CS2 catalog item with its paint seed's pattern measurements."""

    patternClass: NotRequired[PatternClass | None]
    # Blue share of the playside.
    bluePct: NotRequired[float | None]
    # Case Hardened only.
    goldPct: NotRequired[float | None]
    # Case Hardened only.
    purplePct: NotRequired[float | None]
    # Blue share of the backside.
    backsideBluePct: NotRequired[float | None]
    # Case Hardened only.
    backsideGoldPct: NotRequired[float | None]
    # Case Hardened only.
    backsidePurplePct: NotRequired[float | None]
    # Marble Fade only: shares of the playside blade tip.
    redTipPct: NotRequired[float | None]
    blueTipPct: NotRequired[float | None]
    yellowTipPct: NotRequired[float | None]
    # Version of the measurement method.
    patternMethodVersion: NotRequired[float | None]
    # CS2 depot manifest the measurement was taken from.
    patternGameBuild: NotRequired[str | None]
    id: str
    slug: str
    name: str
    localizedName: NotRequired[str]
    nameLocale: NotRequired[str]
    imageUrl: NotRequired[str | None]
    exterior: Literal["FACTORY_NEW", "MINIMAL_WEAR", "FIELD_TESTED", "WELL_WORN", "BATTLE_SCARRED", "NOT_APPLICABLE"]
    itemType: str
    weaponId: NotRequired[str | None]
    weaponName: NotRequired[str | None]
    patternName: NotRequired[str | None]
    rarityName: NotRequired[str | None]
    rarityColor: NotRequired[str | None]
    paintIndex: NotRequired[str | None]
    paintIndexes: list[str]
    minFloat: NotRequired[float | None]
    maxFloat: NotRequired[float | None]
    # The skin's full float range, before clamping to the exterior.
    floatRange: NotRequired[CatalogItemFloatRange]
    variantClassification: NotRequired[str | None]
    souvenirOrigin: NotRequired[Literal["crafted", "both"] | None]
    isStatTrak: bool
    isSouvenir: bool
    familySlug: str | None
    popularityScore: float
    collections: list[CatalogCollection]
    # Null on a Souvenir item whose package is unknown.
    cases: NotRequired[list[CatalogCase] | None]
    pricing: NotRequired[CatalogItemPricing | None]
    pricingUpdatedAt: NotRequired[IsoDateString | None]
    updatedAt: IsoDateString
    # The requested paint seed, or null without one.
    paintSeed: NotRequired[float | None]


class CatalogItemResponse(TypedDict):
    """`GET /v1/catalog/items/:id` and `GET /v1/catalog/items/by-slug/:slug`."""

    success: Literal[True]
    data: CatalogItem
    timestamp: IsoDateString


ScreenerExterior: TypeAlias = Literal["FACTORY_NEW", "MINIMAL_WEAR", "FIELD_TESTED", "WELL_WORN", "BATTLE_SCARRED", "NOT_APPLICABLE"]


ScreenerItemType: TypeAlias = Literal["SKIN", "STICKER", "AGENT", "KEYCHAIN", "PATCH", "GRAFFITI", "MUSIC_KIT", "COLLECTIBLE", "CASE", "KEY", "GLOVE"]


# The class of a price move across venues.
ScreenerMoveClass: TypeAlias = Literal["confirmed", "single_venue_group", "opposed", "thin"]


ScreenerSort: TypeAlias = Literal["askCents", "sales7d", "sales30d", "sales90d", "saleMedian7dCents", "saleMedian30dCents", "saleMedian90dCents", "saleMedian7dVs30d", "saleMedian30dVs90d", "sellHours", "sellSpeedSales", "soldWithin24h", "moveChange", "listingCount", "listingChange7d", "listingChange30d", "daysOfSupply", "volatility", "drawdown", "worstDrawdown", "historicalVar7d95", "rentShare", "shortRentShare"]


# A row factor that can be null.
ScreenerFactor: TypeAlias = Literal["sales", "sellSpeed", "move1d", "move7d", "supply", "risk", "rent"]


class ScreenerRangeFilters(TypedDict):
    """Inclusive bounds on row values. A bound on a factor that can be null leaves
    out rows without a value and counts them in `excluded`."""

    # Best cash ask, USD cents.
    minAskCents: NotRequired[float]
    maxAskCents: NotRequired[float]
    # `sales.median7dVs30d`: 0.1 is 10%.
    minSaleMedian7dVs30d: NotRequired[float]
    maxSaleMedian7dVs30d: NotRequired[float]
    # `sales.median30dVs90d`.
    minSaleMedian30dVs90d: NotRequired[float]
    maxSaleMedian30dVs90d: NotRequired[float]
    # `sales.sales30d`.
    minSales30d: NotRequired[float]
    maxSales30d: NotRequired[float]
    # `sellSpeed.medianHours`.
    minSellHours: NotRequired[float]
    maxSellHours: NotRequired[float]
    # `sellSpeed.soldWithin24hShare`, 0 to 1.
    minSoldWithin24h: NotRequired[float]
    maxSoldWithin24h: NotRequired[float]
    # `supply.change30dPercent`: -20 is -20%.
    minListingChange30d: NotRequired[float]
    maxListingChange30d: NotRequired[float]
    # `supply.daysOfSupply`.
    minDaysOfSupply: NotRequired[float]
    maxDaysOfSupply: NotRequired[float]
    # `risk.weeklyVolatility`. Needs feature `item_risk`.
    minVolatility: NotRequired[float]
    maxVolatility: NotRequired[float]
    # `risk.currentDrawdown`. Needs feature `item_risk`.
    minDrawdown: NotRequired[float]
    maxDrawdown: NotRequired[float]
    # `rent.longRentPerYoupinAsk`.
    minRentShare: NotRequired[float]
    maxRentShare: NotRequired[float]


class ScreenerParams(TypedDict):
    # Best cash ask, USD cents.
    minAskCents: NotRequired[float]
    maxAskCents: NotRequired[float]
    # `sales.median7dVs30d`: 0.1 is 10%.
    minSaleMedian7dVs30d: NotRequired[float]
    maxSaleMedian7dVs30d: NotRequired[float]
    # `sales.median30dVs90d`.
    minSaleMedian30dVs90d: NotRequired[float]
    maxSaleMedian30dVs90d: NotRequired[float]
    # `sales.sales30d`.
    minSales30d: NotRequired[float]
    maxSales30d: NotRequired[float]
    # `sellSpeed.medianHours`.
    minSellHours: NotRequired[float]
    maxSellHours: NotRequired[float]
    # `sellSpeed.soldWithin24hShare`, 0 to 1.
    minSoldWithin24h: NotRequired[float]
    maxSoldWithin24h: NotRequired[float]
    # `supply.change30dPercent`: -20 is -20%.
    minListingChange30d: NotRequired[float]
    maxListingChange30d: NotRequired[float]
    # `supply.daysOfSupply`.
    minDaysOfSupply: NotRequired[float]
    maxDaysOfSupply: NotRequired[float]
    # `risk.weeklyVolatility`. Needs feature `item_risk`.
    minVolatility: NotRequired[float]
    maxVolatility: NotRequired[float]
    # `risk.currentDrawdown`. Needs feature `item_risk`.
    minDrawdown: NotRequired[float]
    maxDrawdown: NotRequired[float]
    # `rent.longRentPerYoupinAsk`.
    minRentShare: NotRequired[float]
    maxRentShare: NotRequired[float]
    game: Game
    # The move class of the `moveWindow` move. `unconfirmed` is any class but
    # `confirmed`; `none` is a flat window. Rows without a move are left out.
    moveClass: NotRequired[Literal["unconfirmed", "none"] | ScreenerMoveClass]
    # The move window, in days, that `moveClass` and the `moveChange` sort read. Default 7.
    moveWindow: NotRequired[Literal[1, 7]]
    itemType: NotRequired[ScreenerItemType]
    # Exact weapon name, any case.
    weaponName: NotRequired[str]
    # Exact rarity name, any case: `Covert`.
    rarity: NotRequired[str]
    exterior: NotRequired[ScreenerExterior]
    isStatTrak: NotRequired[bool]
    # Default `sales30d`. Rows without a value come last, then by
    # `canonicalItemId`. The risk sorts need feature `item_risk`.
    sort: NotRequired[ScreenerSort]
    # Default `desc`.
    order: NotRequired[Literal["asc", "desc"]]
    # 1 to 200, default 50.
    limit: NotRequired[float]
    # `nextCursor` of the previous page. Send the same filters, sort and order with it.
    cursor: NotRequired[str]


class ScreenerBestAsk(TypedDict):
    # USD cents, before fees.
    cents: Cents
    market: str
    observedAt: IsoDateString
    # No cash venue had a fresh ask, so this is the cheapest stale one.
    stale: bool


class ScreenerSales(TypedDict):
    # The last closed UTC day of every window.
    windowEnd: str
    sales7d: float
    sales30d: float
    sales90d: float
    median7dCents: Cents | None
    median30dCents: Cents | None
    median90dCents: Cents | None
    # `median7dCents / median30dCents - 1`. The 30 days include the 7.
    median7dVs30d: float | None
    # `median30dCents / median90dCents - 1`.
    median30dVs90d: float | None
    # Cash venues with sales in the 30 days.
    venues30d: list[str]


class ScreenerSellSpeed(TypedDict):
    asOf: IsoDateString
    basis: Literal["item", "pooled"]
    priceTier: Literal["under_5", "5_to_50", "50_to_500", "500_plus"]
    windowDays: float
    referencePriceCents: Cents
    referenceSales: float
    # Sales at 1.00x to 1.03x the reference price.
    bandSales: float
    # Median hours from listing to sale in the band; null below 5 band sales.
    medianHours: float | None
    soldWithin24hShare: float | None


class ScreenerMoveSales(TypedDict):
    window: float | None
    baseline: float | None


ScreenerMove = TypedDict(
    "ScreenerMove",
    {
        "asOf": IsoDateString,
        "windowDays": Literal[1, 7],
        "from": str,
        "to": str,
        "direction": Literal["up", "down", "flat"],
        "class": ScreenerMoveClass | None,
        # The change of the western cash median: 0.08 is 8%.
        "change": float,
        "venues": float,
        "agreeing": float,
        "youpinChange": float | None,
        "steamChange": float | None,
        "sales": ScreenerMoveSales,
    },
)


class ScreenerSupply(TypedDict):
    asOf: IsoDateString
    listingCount: float | None
    # Percent: -4.2 is -4.2%.
    change7dPercent: float | None
    change30dPercent: float | None
    markets30d: list[str]
    daysOfSupply: float | None
    # Cash sales behind `daysOfSupply`.
    supplySales: float | None
    salesWindowEnd: str | None


class ScreenerRisk(TypedDict):
    # The window's last day.
    windowEnd: str
    saleDays: float
    weeklyVolatility: float | None
    currentDrawdown: float | None
    maxDrawdown: float | None
    historicalVar7d95: float | None


class ScreenerRent(TypedDict):
    observedAt: IsoDateString
    status: Literal["current", "stale"]
    # Cheapest long-lease daily rent ask over Youpin's sale ask.
    longRentPerYoupinAsk: float
    shortRentPerYoupinAsk: float | None
    rentalListings: float
    youpinAskUsdMicros: float


class ScreenerMissing(TypedDict):
    factor: ScreenerFactor
    # `no_data`: the input has no row for the item. `not_per_phase`: the input is
    # kept per Steam name or Youpin template, so a Doppler phase has none.
    # `input_unavailable`: the input could not be read for this build.
    # `not_in_plan`: the key's plan does not include it. `not_for_game`: the game
    # has no such input, as Rust has no sell speed, price moves or rent.
    reason: Literal["no_data", "not_per_phase", "input_unavailable", "not_in_plan", "not_for_game"]


class ScreenerRow(TypedDict):
    """One CS2 or Rust item with a cash ask. A null factor is named in `missing`
    with the reason. Rust rows have `exterior: "NOT_APPLICABLE"` and null
    `weaponName` and `rarity`."""

    canonicalItemId: str
    marketHashName: str
    # Empty unless Doppler.
    phase: str
    itemType: ScreenerItemType
    weaponName: str | None
    rarity: str | None
    exterior: ScreenerExterior
    isStatTrak: bool
    bestAsk: ScreenerBestAsk
    sales: ScreenerSales | None
    sellSpeed: ScreenerSellSpeed | None
    move1d: ScreenerMove | None
    move7d: ScreenerMove | None
    supply: ScreenerSupply | None
    risk: ScreenerRisk | None
    rent: ScreenerRent | None
    missing: list[ScreenerMissing]


class ScreenerInput(TypedDict):
    input: Literal["asks", "sales", "sellSpeed", "move1d", "move7d", "supply", "risk", "rent"]
    # Null when the input could not be read for this build.
    asOf: str | None
    # Rows holding the factor.
    rows: float


class ScreenerExcluded(TypedDict):
    filter: str
    # Rows the filter left out for having no value, over the whole table.
    rows: float


class ScreenerResponse(TypedDict):
    """`GET /v2/screener`."""

    game: Game
    # When the table was built.
    builtAt: IsoDateString
    # Rows in the table.
    rows: float
    inputs: list[ScreenerInput]
    # Rows matching every filter.
    matched: float
    excluded: list[ScreenerExcluded]
    sort: ScreenerSort
    order: Literal["asc", "desc"]
    items: list[ScreenerRow]
    # Null on the last page.
    nextCursor: str | None
    method: list[str]


class AppliedCount(TypedDict):
    # How many of the sticker the copy carries, 1 to 5; 5 also counts copies with more.
    count: float
    copies: float


class AppliedItem(TypedDict):
    # The item the sticker is applied to. Doppler phases fold into their finish.
    marketHashName: str
    copies: float
    listedNow: float


class AppliedCounts(TypedDict):
    """Copies seen with a sticker applied: a lower bound, not the number applied in
    the game. A copy is one item, paint seed and float to 8 decimals."""

    # Copies ever seen with the sticker applied.
    copies: float
    # Copies last seen in the 30 days before `generatedAt`.
    last30Days: float
    # Copies seen listed in the 2 days before the latest hourly update. A copy sold since can still count.
    listedNow: float
    # Copies by how many of the sticker they carry, 1 to 5, every count listed.
    byCount: list[AppliedCount]
    # The 10 items with the most copies, most first.
    topItems: list[AppliedItem]
    # Venues that listed or sold at least one of these copies.
    markets: list[str]


class AppliedWeek(TypedDict):
    # Monday of the UTC week.
    week: str
    # Non-souvenir copies first seen in the week.
    newCopies: float
    newSouvenirCopies: float
    # The week a source starts. It takes in copies that existed before, so it is not a count of new applications.
    backlog: bool


class AppliedSeries(TypedDict):
    # The first archived sale that names its stickers. Copies sold before it count in the first week.
    start: str
    # The oldest listing sighting kept. Weeks before it count sold copies only.
    listingsFrom: str | None
    weeks: list[AppliedWeek]


class AppliedLooseSupply(TypedDict):
    """The loose sticker on cash marketplaces."""

    # Start of the latest settled UTC sampling hour.
    asOf: IsoDateString
    # Loose copies listed: the sum of each market's highest count in the hour. Null without a current observation.
    listingCount: float | None
    markets: list[str]
    # Change in the listing count over 30 days, in percent, on markets comparable at both ends.
    changePercent30Days: float | None


class AppliedStickerResponse(TypedDict):
    """`GET /v2/public/applied-stickers`. Counts update every hour."""

    sticker: str
    canonicalItemId: str
    generatedAt: IsoDateString
    # What the counts mean.
    counting: str
    nonSouvenir: AppliedCounts
    # Souvenir items, which drop with their tournament stickers already applied.
    souvenir: AppliedCounts
    # Copies by the week they were first seen.
    firstSeenWeekly: AppliedSeries
    # Null when the supply read has no answer.
    looseSupply: AppliedLooseSupply | None


class MajorApplied(TypedDict):
    """`applied` on a `GET /v2/public/majors/{slug}` item: copies seen with that
    sticker applied, as of the publication. Null for charms, viewer passes and
    capsules, and when the counts were unavailable; absent from publications
    before 2026-12-19."""

    # Non-souvenir copies ever seen.
    copies: float
    last30Days: float
    # Non-souvenir copies seen listed in the last 2 days.
    listedNow: float
    souvenirCopies: float


class StickerScrapeCell(TypedDict):
    """One scrape band and sticker price band of `StickerScrapeResponse`."""

    # The cell holds stickers with wear above this.
    wearAbove: float
    # The cell holds stickers with wear up to and including this.
    wearAtMost: float
    # The cell holds stickers whose loose price is at least this.
    priceFromCents: Cents
    # The cell holds stickers whose loose price is below this. Null for the top band.
    priceBelowCents: Cents | None
    # The share of an intact sticker's value a sticker in this cell adds, 0 to 1:
    # `share` over `intactShare`. Sticker value uses it as a slot's `scrapeFactor`.
    factor: float
    # Sales in the window in this cell, the holdout included.
    sales: float
    # Of those, the sales on or after `holdoutFrom`.
    holdoutSales: float
    # Median share of the stickers' value buyers paid over a plain copy of the skin.
    share: float
    # The same median for intact stickers of the price band.
    intactShare: float
    # One-sided Mann-Whitney p that the cell paid less than intact stickers of its price band, before `holdoutFrom`.
    trainP: float
    # The same test on or after `holdoutFrom`.
    holdoutP: float


# `GET /v2/public/sticker-scrape`. Fitted once a UTC day. Before the first fit
# `builtAt`, `from`, `to` and `holdoutFrom` are null and `cells` is empty.
StickerScrapeResponse = TypedDict(
    "StickerScrapeResponse",
    {
        # Changes when the bands, the sale rule or the test change.
        "methodVersion": float,
        "builtAt": IsoDateString | None,
        # First UTC sale day the fit read, `YYYY-MM-DD`.
        "from": str | None,
        # The fit read sales before this UTC day.
        "to": str | None,
        # First UTC day of the holdout, the last third of the window.
        "holdoutFrom": str | None,
        # Sales with stickers, sticker wear and a share that the fit read.
        "sales": float,
        # Of those, the sales with at least 80% of their sticker value in one cell, intact included.
        "cellSales": float,
        # Published cells only. A scraped sticker outside them has `scrapeFactor` null.
        "cells": list[StickerScrapeCell],
    },
)


ExecutionSide: TypeAlias = Literal["buy", "sell"]


class ExecutionFillPrice(TypedDict):
    """A price in another currency, converted to USD at the rate of `executedAt`'s UTC day."""

    # One unit, as a decimal string such as `"13.10"`.
    amount: str
    # ISO 4217, such as `EUR` or `CNY`.
    currency: str


class ExecutionFill(TypedDict):
    """One of your fills. Send exactly one of `priceUsdCents` and `price`; a fill with both or neither comes back `invalid`."""

    # The exact market hash name, slug or canonical item id, tried in that order.
    item: str
    side: ExecutionSide
    # A SkinPricer market id such as `dmarket`. Without it the fill is still scored and `venueQuote` is null.
    venue: NotRequired[str | None]
    # One unit in USD cents: what a buyer paid, or the sale price before fees.
    priceUsdCents: NotRequired[Cents | None]
    price: NotRequired[ExecutionFillPrice | None]
    # Defaults to 1.
    quantity: NotRequired[float]
    # ISO 8601, within the last 90 days.
    executedAt: IsoDateString
    # Your own id for the fill, returned with its result. Up to 128 characters.
    reference: NotRequired[str | None]


class ExecutionCheckParams(TypedDict):
    game: Game
    # 1 to 2,000 fills.
    fills: list[ExecutionFill]


class ExecutionBestAsk(TypedDict):
    market: str
    priceCents: Cents


class ExecutionBestBid(TypedDict):
    market: str
    priceCents: Cents
    # After the venue's seller fees, under the API key's fee profile when it has one. Null where the venue's seller net is not modelled.
    netCents: Cents | None


class ExecutionVenueQuote(TypedDict):
    """The fill venue's own lowest ask and highest bid in the bucket."""

    askCents: Cents | None
    bidCents: Cents | None


class ExecutionSaleMedian(TypedDict):
    """Cash listing sales of the item within one hour either side of `executedAt`."""

    # Null below 3 sales.
    priceCents: Cents | None
    saleCount: float


# Why a fill was not scored. `float_sensitive`: a CS2 item whose sales differ
# by float too much to compare a copy with the cheapest ask.
# `no_quote_in_bucket`: no cash ask (buy) or servable cash bid (sell) in the bucket.
ExecutionUnscoredReason: TypeAlias = Literal["invalid", "unknown_item", "ambiguous_item", "too_old", "no_fx_rate", "float_sensitive", "no_quote_in_bucket"]


class ExecutionCheckResult(TypedDict):
    """One fill, compared with the 10-minute UTC bucket that holds `executedAt`."""

    reference: str | None
    canonicalItemId: str | None
    marketHashName: str | None
    side: ExecutionSide | None
    venue: str | None
    quantity: float | None
    # One unit, as sent or converted; null when it could not be read or converted.
    priceUsdCents: Cents | None
    executedAt: IsoDateString | None
    # Start of the 10-minute bucket.
    bucket: IsoDateString | None
    # The lowest ask of a cash venue in the bucket.
    bestAsk: ExecutionBestAsk | None
    # The highest servable cash bid in the bucket. Null without a best ask.
    bestBid: ExecutionBestBid | None
    # Null without a venue or without its quotes.
    venueQuote: ExecutionVenueQuote | None
    # Venues with an ask or a bid in the bucket.
    venuesInBucket: float
    saleMedian: ExecutionSaleMedian | None
    # Basis points from the best price on the fill's side: positive when a buy paid more than the best ask or a sell got less than the best bid. Null, never 0, when unscored.
    vsBestBps: float | None
    # The same against the sale median; null when unscored or without a median.
    vsSaleMedianBps: float | None
    # Null when scored.
    unscoredReason: ExecutionUnscoredReason | None
    message: str | None


class ExecutionCheckTotals(TypedDict):
    """One venue and side, over the fills with a price."""

    venue: str | None
    side: ExecutionSide
    # Fills with a price.
    fills: float
    scoredFills: float
    quantity: float
    # Price times quantity.
    volumeUsdCents: Cents
    medianVsBestBps: float | None
    p90VsBestBps: float | None
    # Paid above the best ask (buys) or left below the best bid (sells), times quantity, over the scored fills. A fill better than the best adds nothing.
    overBestCents: Cents


class ExecutionCheckResponse(TypedDict):
    """`POST /v2/execution-check`."""

    game: Game
    checkedAt: IsoDateString
    # One result per fill, in the order sent.
    results: list[ExecutionCheckResult]
    totals: list[ExecutionCheckTotals]


# How far a container's valuation goes. `available` and `estimated` carry
# statistics; the others carry an `unavailableReason`.
UnboxingStatus: TypeAlias = Literal["available", "estimated", "incomplete", "unsupported", "awaiting_catalog"]


# `fresh_cash_bids`: every outcome has a fresh cash bid.
# `unpriced_outcomes_zero`: outcomes without one count as zero proceeds.
UnboxingStatisticsBasis: TypeAlias = Literal["fresh_cash_bids", "unpriced_outcomes_zero"]


# Estimates in the model. `unpriced_outcomes_zero`: outcomes without a fresh
# cash bid count as zero proceeds. `uniform_float_wear`: wear odds assume a
# uniform float within the source bounds. `doppler_phase_proxy`: Doppler
# phases share the price without a phase. `assumed_key_price`: the key costs an
# assumed USD store price.
UnboxingCaveat: TypeAlias = Literal["unpriced_outcomes_zero", "uniform_float_wear", "doppler_phase_proxy", "assumed_key_price"]


# Where the key cost comes from. A valuation can also report `override`, a `keyCostCents` you passed.
UnboxingKeyCostSource: TypeAlias = Literal["assumed_usd_key_price", "keyless"]


# `pattern_class`: a pattern class of the finish from the game's pattern
# tables (Case Hardened, Marble Fade, Doppler gems); every class is listed, so
# the classes of a finish or phase sum to its drop probability.
# `premium_seed`: a seed or Fade bucket with a confirmed premium.
# `doppler_phase`: one Doppler phase. `float_tail`: the top 1% or the next 1%
# of the finish's float range.
UnboxingRarePullKind: TypeAlias = Literal["pattern_class", "premium_seed", "doppler_phase", "float_tail"]


UnboxingRarePullPremiumSource: TypeAlias = Literal["seed_premium", "phase_cash_bid", "float_premium"]


# `counted`: adds to `evWithRarePulls`. `not_counted`: priced, but with no
# confirmed premium over the plain copy, so it adds nothing. `not_priced`: no
# premium or bid is published; it adds nothing and is not a zero value.
UnboxingRarePullStatus: TypeAlias = Literal["counted", "not_counted", "not_priced"]


class UnboxingQuote(TypedDict):
    market: str
    # Integer USD cents. An outcome bid is net of seller fees.
    priceCents: Cents
    # `ask` on `caseQuote`, `bid` on an outcome quote.
    priceKind: Literal["ask", "bid"]
    # True only for a fresh case ask on a market with a retail checkout. Always false on an outcome bid.
    purchasable: bool
    updatedAt: IsoDateString


class UnboxingOutcome(TypedDict):
    canonicalItemId: str | None
    familyName: str
    exterior: ScreenerExterior
    isStatTrak: bool
    rare: bool
    # Unconditional probability per opening, unpriced outcomes included.
    probability: float
    quote: UnboxingQuote | None
    missingReason: str | None


class UnboxingStatistics(TypedDict):
    expectedProceedsCents: Cents
    expectedProfitCents: Cents
    # EV / opening cost minus one, in basis points.
    edgeBps: float
    profitProbability: float
    rareSpecialProbability: float
    payoffMedianCents: Cents
    # 5th percentile of proceeds minus case and key cost.
    payoffP05Cents: Cents
    payoffP95Cents: Cents
    # `max(0, -payoffP05Cents)`.
    valueAtRisk5Cents: Cents
    varianceCentsSquared: float


UnboxingRarePullFloatRange = TypedDict(
    "UnboxingRarePullFloatRange",
    {
        "from": float,
        "to": float,
    },
)


class UnboxingRarePull(TypedDict):
    """A special copy of a covert, knife or glove finish, with its odds and value."""

    kind: UnboxingRarePullKind
    familyName: str
    label: str
    phase: str | None
    # Paint seeds in the pull, out of the 1,001 seeds 0 to 1000.
    seedCount: float | None
    floatRange: UnboxingRarePullFloatRange | None
    # Unconditional probability per opening.
    probability: float
    # `round(1 / probability)`.
    oneInOpens: float | None
    # Fresh net cash bid of the plain copy, averaged over the priced wears and StatTrak. For a Doppler phase, the copy without a phase.
    plainValueCents: Cents | None
    # `plainValueCents` times the premium, or a Doppler phase's own cash bid. Null when nothing priced it.
    valueCents: Cents | None
    premiumMultiplier: float | None
    premiumSource: UnboxingRarePullPremiumSource
    # The sales the seed premium read, or the float premium market.
    premiumSourceDetail: str | None
    # Sales behind the premium.
    sampleSize: float | None
    status: UnboxingRarePullStatus
    reason: str | None
    # Probability within this pull that nothing priced.
    unpricedProbability: float
    # What the pull adds to EV per opening: probability times (value minus plain value) when counted, else 0.
    evContributionCents: float


class UnboxingValuation(TypedDict):
    """`GET /v1/containers/{id}/unboxing-ev` and `GET /v1/containers/{id}/nav`."""

    containerId: str
    slug: str
    name: str
    game: Literal["cs2"]
    status: UnboxingStatus
    unavailableReason: str | None
    caseQuote: UnboxingQuote | None
    keyCostCents: Cents | None
    keyCostSource: Literal["override"] | UnboxingKeyCostSource | None
    openingCostCents: Cents | None
    # Expected proceeds minus key cost.
    navCents: Cents | None
    # Case price / NAV minus one, in basis points. Null when NAV is not positive.
    premiumBps: float | None
    statistics: UnboxingStatistics | None
    statisticsBasis: UnboxingStatisticsBasis | None
    # Probability that resolves to catalog items.
    catalogCoverageProbability: float
    # Probability with a fresh cash bid. Missing probability is never redistributed.
    pricedProbability: float
    unpricedProbability: float
    # Probability times proceeds over priced outcomes only. Not the EV when coverage is incomplete.
    pricedContributionCents: float
    outcomes: list[UnboxingOutcome]
    caveats: list[UnboxingCaveat]
    assumptions: list[str]
    oddsSource: str
    modelVersion: str
    feeModelVersion: str
    calculatedAt: IsoDateString
    rarePullsModelVersion: NotRequired[str]
    # Null when the premium sources are not served.
    rarePulls: NotRequired[list[UnboxingRarePull] | None]
    # Sum of the pulls' `evContributionCents`, rounded. A copy that is two kinds of pull counts in both.
    rarePullsExtraCents: NotRequired[Cents | None]
    # `statistics.expectedProceedsCents` plus `rarePullsExtraCents`. The plain EV is unchanged. Null when EV is null.
    evWithRarePulls: NotRequired[Cents | None]


class UnboxingParams(TypedDict):
    # Assumed key cost in USD cents, 0 to 100000.
    keyCostCents: NotRequired[float]


class UnboxingSimulateParams(TypedDict):
    # Assumed key cost in USD cents, 0 to 100000.
    keyCostCents: NotRequired[float]
    # Independent single-opening trials, 1 to 10000. Defaults to 1000.
    n: NotRequired[float]
    # uint32 seed for a reproducible run. Defaults to 574.
    seed: NotRequired[float]


class UnboxingHistogramBin(TypedDict):
    payoffCents: Cents
    count: float


class UnboxingSimulation(TypedDict):
    n: float
    seed: float
    # Sampled statistics over `n` single openings, on the valuation's statistics basis.
    statistics: UnboxingStatistics
    histogram: list[UnboxingHistogramBin]


class UnboxingSimulationResponse(TypedDict):
    """`GET /v1/containers/{id}/simulate`. `simulation` is null when the valuation has no statistics."""

    valuation: UnboxingValuation
    simulation: UnboxingSimulation | None


class UnboxingIndexConstituent(TypedDict):
    containerId: str
    canonicalItemId: str
    slug: str
    caseQuote: UnboxingQuote
    keyCostCents: Cents
    keyCostSource: UnboxingKeyCostSource
    openingCostCents: Cents
    expectedProceedsCents: Cents
    edgeBps: float
    statisticsBasis: UnboxingStatisticsBasis
    unpricedProbability: float
    # Outcomes counted as zero proceeds. Their quotes stay null.
    unpricedOutcomes: list[UnboxingOutcome]
    caveats: list[UnboxingCaveat]


class UnboxingIndexExclusion(TypedDict):
    containerId: str
    canonicalItemId: str
    slug: str
    status: UnboxingStatus
    pricedProbability: float
    reason: str


class UnboxingIndexSnapshot(TypedDict):
    """`GET /v1/index/unboxing-ev`. Built every five minutes. 100 is breakeven."""

    # 100 plus the mean constituent edge in percentage points.
    value: float | None
    meanEdgeBps: float | None
    methodology: Literal["equal_weight_ev_to_opening_cost"]
    includedCount: float
    excludedCount: float
    constituents: list[UnboxingIndexConstituent]
    exclusions: list[UnboxingIndexExclusion]
    modelVersion: str
    feeModelVersion: str
    calculatedAt: IsoDateString
    # When the oldest catalog and quote read of the snapshot started.
    asOf: IsoDateString
    ageSeconds: float
    maxAgeSeconds: float


class UnboxingTopRarePull(TypedDict):
    """A priced special copy worth more than the plain copy."""

    kind: UnboxingRarePullKind
    familyName: str
    label: str
    phase: str | None
    # Probability per opening.
    probability: float
    oneInOpens: float
    # Net cash bid of the plain copy.
    plainValueCents: Cents
    valueCents: Cents


UnboxingRarePullSort: TypeAlias = Literal["chance", "share"]


class UnboxingRarePullsParams(TypedDict):
    # Count only special copies worth at least this, in USD cents. Defaults to 0.
    minValueCents: NotRequired[float]
    # `chance` (default) or `share`.
    sort: NotRequired[UnboxingRarePullSort]


class UnboxingRarePullRankingRow(TypedDict):
    rank: float
    containerId: str
    canonicalItemId: str
    slug: str
    # Sum of the per-opening probabilities of the special copies worth at least `minValueCents`. Pulls can overlap, so this is an upper bound on the chance of at least one.
    chance: float
    oneInOpens: float | None
    # Special copies worth at least `minValueCents`.
    specialCount: float
    # Plain EV.
    expectedProceedsCents: Cents | None
    rarePullsExtraCents: Cents
    evWithRarePulls: Cents | None
    # `rarePullsExtraCents / evWithRarePulls`, in basis points. Null without EV.
    shareBps: float | None
    topRarePull: UnboxingTopRarePull | None


class UnboxingRarePullRanking(TypedDict):
    """`GET /v1/index/unboxing-rare-pulls`. Read from the same snapshot as the index."""

    sort: UnboxingRarePullSort
    minValueCents: Cents
    containers: list[UnboxingRarePullRankingRow]
    rarePullsModelVersion: str
    calculatedAt: IsoDateString
    asOf: IsoDateString
    ageSeconds: float
    maxAgeSeconds: float


class UnboxingSummaryEstimate(TypedDict):
    # Expected seller-net cash proceeds of one opening.
    expectedProceedsCents: Cents
    # Container ask plus key cost.
    openingCostCents: Cents
    caseQuote: UnboxingQuote
    keyCostCents: Cents
    keyCostSource: UnboxingKeyCostSource
    expectedProfitCents: Cents
    edgeBps: float
    statisticsBasis: UnboxingStatisticsBasis
    unpricedProbability: float


class UnboxingSummary(TypedDict):
    """`GET /v1/public/containers/{id}/unboxing-summary`. The container's index numbers."""

    containerId: str
    canonicalItemId: str
    slug: str
    game: Literal["cs2"]
    status: UnboxingStatus
    unavailableReason: str | None
    # Null when the index excludes the container.
    estimate: UnboxingSummaryEstimate | None
    caveats: list[UnboxingCaveat]
    modelVersion: str
    feeModelVersion: str
    calculatedAt: IsoDateString
    asOf: IsoDateString
    ageSeconds: float
    maxAgeSeconds: float
    # The three most valuable special copies, with their odds. Empty when none is priced.
    topRarePulls: NotRequired[list[UnboxingTopRarePull]]


class AuctionsEndingParams(TypedDict):
    # Auctions ending within this many hours, 1 to 24. Defaults to 24.
    hours: NotRequired[float]
    # An exact CS2 market hash name, without a Doppler phase.
    item: NotRequired[str]
    # Lowest current price: the top bid, or the starting price before the first bid.
    minPriceCents: NotRequired[Cents]
    # Highest current price, as `minPriceCents`.
    maxPriceCents: NotRequired[Cents]
    phase: NotRequired[DopplerPhase]
    # The seed's pattern class from the game files, or the seed premium's fitted class, case-insensitive.
    patternClass: NotRequired[str]
    # Only copies whose float ranks at or below this among the copies of the item seen (1 is the lowest float).
    maxFloatRank: NotRequired[float]
    # Only copies whose stickers carry this craft tag.
    craftTag: NotRequired[ListingStickerCraftTag]
    # 1 to 500. Defaults to 100.
    limit: NotRequired[float]


class AuctionFeed(TypedDict):
    polledAt: IsoDateString | None
    # Every auction ending before this was listed by the last poll; null when it read the whole feed or no poll has run.
    coveredUntil: IsoDateString | None
    feedExhausted: bool


class AuctionSticker(TypedDict):
    name: str
    slot: float
    wear: float | None


class AuctionCharm(TypedDict):
    name: str
    pattern: float | None


# Why `estimateCents` is null. `no_premium`: no float or seed premium is
# published for the copy; `plainPriceCents` is still the plain copy's price.
AuctionEstimateReason: TypeAlias = Literal["item_not_found", "no_plain_price", "no_premium"]


class AuctionPremium(TypedDict):
    # What the attribute adds to `plainPriceCents`.
    premiumCents: Cents
    multiplier: float
    # Sales behind the premium.
    comparableSaleCount: float


class AuctionSeedPremium(TypedDict):
    # What the attribute adds to `plainPriceCents`.
    premiumCents: Cents
    multiplier: float
    # Sales behind the premium.
    comparableSaleCount: float
    # The fitted pattern class the premium pools, if any.
    patternClass: str | None


class AuctionEstimate(TypedDict):
    """Taken once, when the auction first enters the 24-hour window."""

    estimatedAt: IsoDateString
    # `plainPriceCents` plus the larger of `floatPremium` and `seedPremium`, never their sum. Null with `estimateReason`.
    estimateCents: Cents | None
    estimateReason: AuctionEstimateReason | None
    # The plain copy's price the premiums apply to, as `POST /v2/inventory/copies` prices it.
    plainPriceCents: Cents | None
    appliedPremium: Literal["float", "seed"] | None
    floatPremium: AuctionPremium | None
    # Why `floatPremium` is null, as `POST /v2/inventory/copies` reports it.
    floatPremiumReason: str | None
    seedPremium: AuctionSeedPremium | None
    # Why `seedPremium` is null, as `POST /v2/inventory/copies` reports it.
    seedPremiumReason: str | None


class EndingAuction(TypedDict):
    # CSFloat's listing id.
    listingId: str
    url: str
    marketHashName: str
    canonicalItemId: str | None
    float: float | None
    paintSeed: float | None
    phase: str | None
    patternClass: str | None
    floatRank: float | None
    # Copies `floatRank` counts among.
    floatRankOf: float | None
    stickers: list[AuctionSticker]
    # The applied stickers at their cash asks, with craft tags.
    stickerValue: ListingStickerValue | None
    charms: list[AuctionCharm]
    # The top bid; null before the first bid.
    currentBidCents: Cents | None
    # Null when CSFloat does not state it.
    bidCount: float | None
    # The starting price.
    reservePriceCents: Cents | None
    minNextBidCents: Cents | None
    endsAt: IsoDateString
    # When the poll last listed the auction.
    seenAt: IsoDateString
    # Null for a minute or two after the auction first enters the 24-hour window, until it is valued.
    estimate: AuctionEstimate | None


class AuctionsEndingResponse(TypedDict):
    feed: AuctionFeed
    # Auctions matching the filters before the limit.
    matched: float
    # Soonest end first.
    auctions: list[EndingAuction]


# `low_float`: within 0.01 of its wear's lowest float. `premium_pattern`: a
# seed in one of the item's pattern tiers. `doppler_gem`: Ruby, Sapphire,
# Black Pearl or Emerald. `sticker_craft`: 4 or more stickers. `plain`: none
# of these.
AuctionKind: TypeAlias = Literal["low_float", "premium_pattern", "doppler_gem", "sticker_craft", "plain"]


class AuctionKindSummary(TypedDict):
    kind: AuctionKind
    # Auction sales of this kind.
    sales: float
    # Of those, sales with a buy-now median to compare with.
    compared: float
    medianRatio: float | None
    p90Ratio: float | None
    # Share of compared sales above 1.5 times the buy-now median.
    shareOver150Pct: float | None


class AuctionResultSale(TypedDict):
    # CSFloat's listing id.
    listingId: str
    soldAt: IsoDateString
    # Final price.
    priceCents: Cents
    phase: str | None
    float: float | None
    paintSeed: float | None
    stickerCount: float | None
    kinds: list[AuctionKind]
    # The item's CSFloat buy-now median over the 7 days before the sale day; null under 5 sales.
    buyNowMedianCents: Cents | None
    buyNowSaleCount: float
    # `priceCents / buyNowMedianCents`.
    ratio: float | None


AuctionResultsResponse = TypedDict(
    "AuctionResultsResponse",
    {
        "marketHashName": str,
        "from": IsoDateString,
        "to": IsoDateString,
        "kinds": list[AuctionKindSummary],
        # Newest first.
        "sales": list[AuctionResultSale],
    },
)


class PopulationCounts(TypedDict):
    """Distinct copies (item, paint seed and float to 8 decimals) seen on
    listings and sales: a lower bound, not the number in existence."""

    seen: float
    # Copies last seen in the 30 days before `generatedAt`.
    seen30d: float
    # Copies last seen in the 365 days before `generatedAt`.
    seen365d: float
    # Copies whose newest listing row is listed and under 30 minutes old.
    listedNow: float


class PopulationPhase(TypedDict):
    seen: float
    # Copies last seen in the 30 days before `generatedAt`.
    seen30d: float
    # Copies last seen in the 365 days before `generatedAt`.
    seen365d: float
    # Copies whose newest listing row is listed and under 30 minutes old.
    listedNow: float
    # Null for copies no sighting named a phase for.
    phase: DopplerPhase | None


class PopulationPatternClass(TypedDict):
    seen: float
    # Copies last seen in the 30 days before `generatedAt`.
    seen30d: float
    # Copies last seen in the 365 days before `generatedAt`.
    seen365d: float
    # Copies whose newest listing row is listed and under 30 minutes old.
    listedNow: float
    # The Doppler phase whose seeds the class ranks; null for other finishes and the unknown class.
    phase: str | None
    # A pattern class, or null for seeds without a measurement.
    patternClass: str | None


class PopulationBlueBand(TypedDict):
    """A 10-point band of playside blue share. Both edges are null for seeds without a measurement."""

    seen: float
    # Copies last seen in the 30 days before `generatedAt`.
    seen30d: float
    # Copies last seen in the 365 days before `generatedAt`.
    seen365d: float
    # Copies whose newest listing row is listed and under 30 minutes old.
    listedNow: float
    fromPct: float | None
    toPct: float | None


class PopulationFloatBand(TypedDict):
    """A 0.01 float band. `toFloat` is exclusive, except that a band ending at 1 includes 1."""

    seen: float
    # Copies last seen in the 30 days before `generatedAt`.
    seen30d: float
    # Copies last seen in the 365 days before `generatedAt`.
    seen365d: float
    # Copies whose newest listing row is listed and under 30 minutes old.
    listedNow: float
    fromFloat: float
    toFloat: float


class PopulationVariant(TypedDict):
    """One market hash name of the finish."""

    marketHashName: str
    exterior: str
    statTrak: bool
    souvenir: bool
    copies: PopulationCounts
    # The earliest listing or sale of any copy, not the release date. Null without a copy.
    firstSeenAt: IsoDateString | None
    # The venues at least one counted copy was seen on.
    venues: list[str]
    # Unknown phase last. Null for a finish without phases.
    phases: list[PopulationPhase] | None
    # Unknown class last. Null for a finish without CS2 pattern measurements.
    patternClasses: list[PopulationPatternClass] | None
    # Unknown band last. Null when `patternClasses` is, and for Doppler finishes.
    blueBands: list[PopulationBlueBand] | None
    # Bands without a copy are left out.
    floatBands: list[PopulationFloatBand]


class PopulationResponse(TypedDict):
    """`GET /v2/public/population`."""

    # The item as requested.
    item: str
    # The finish counted, without star or StatTrak.
    finish: str
    generatedAt: IsoDateString
    # What the counts count.
    counting: str
    # One entry per market hash name, by name.
    variants: list[PopulationVariant]


class CopyCheckPopulationFields(TypedDict):
    """Population fields on new `/v2/public/copy-checks` responses. Revisions saved before them lack both."""

    population: NotRequired[CopyPopulation | None]
    populationReason: NotRequired[CopyPopulationReason | None]


# The 39 currencies a Steam wallet can hold.
SteamWalletCurrency: TypeAlias = Literal["USD", "GBP", "EUR", "CHF", "RUB", "PLN", "BRL", "JPY", "NOK", "IDR", "MYR", "PHP", "SGD", "THB", "VND", "KRW", "TRY", "UAH", "MXN", "CAD", "AUD", "NZD", "CNY", "INR", "CLP", "PEN", "COP", "ZAR", "HKD", "TWD", "SAR", "AED", "ARS", "ILS", "KZT", "KWD", "QAR", "CRC", "UYU"]


# Units of each wallet currency per 1 USD.
SteamFxRates: TypeAlias = dict[SteamWalletCurrency, float]


class SteamFxSet(TypedDict):
    """One set of rates Steam converted Community Market prices at."""

    # When these rates were first seen in use. Steam switched to them after `changedAfter` and by this time.
    effectiveAt: IsoDateString
    # When the previous rates were last seen in use. Null for the first set recorded.
    changedAfter: IsoDateString | None
    # When these rates were last seen still in use.
    confirmedAt: IsoDateString
    # The midpoint of `ratesLow` and `ratesHigh`.
    rates: SteamFxRates
    # Steam's exact rate lies between `ratesLow` and `ratesHigh`.
    ratesLow: SteamFxRates
    ratesHigh: SteamFxRates


class SteamFxCurrentResponse(TypedDict):
    """`GET /v2/public/fx/steam`."""

    # When these rates were first seen in use. Steam switched to them after `changedAfter` and by this time.
    effectiveAt: IsoDateString
    # When the previous rates were last seen in use. Null for the first set recorded.
    changedAfter: IsoDateString | None
    # When these rates were last seen still in use.
    confirmedAt: IsoDateString
    # The midpoint of `ratesLow` and `ratesHigh`.
    rates: SteamFxRates
    # Steam's exact rate lies between `ratesLow` and `ratesHigh`.
    ratesLow: SteamFxRates
    ratesHigh: SteamFxRates
    base: Literal["USD"]
    # False when no read has confirmed these rates for 2 hours. The rates are still served.
    fresh: bool


SteamFxHistoryParams = TypedDict(
    "SteamFxHistoryParams",
    {
        # Start of the range: a Date, a UTC date, or a date-time with Z or an offset. Defaults to 30 days before `to`.
        "from": NotRequired[datetime | str],
        # End of the range, exclusive, in the same forms as `from`. Defaults to now, and a later `to` stops at now. A range covers at most 366 days.
        "to": NotRequired[datetime | str],
    },
)


# `GET /v2/public/fx/steam/history`.
SteamFxHistoryResponse = TypedDict(
    "SteamFxHistoryResponse",
    {
        "base": Literal["USD"],
        "from": IsoDateString,
        # Exclusive.
        "to": IsoDateString,
        # Oldest first. The first is the set in effect at `from`; each applies until
        # the next one's `effectiveAt`. Empty when `to` is before the first set recorded.
        "sets": list[SteamFxSet],
    },
)
