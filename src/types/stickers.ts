import type { Cents, IsoDateString } from "./shared";

/**
 * Copies seen with a sticker applied: a lower bound, not the number applied in
 * the game. A copy is one item, paint seed and float to 8 decimals.
 */
export interface AppliedCounts {
  /** Copies ever seen with the sticker applied. */
  copies: number;
  /** Copies last seen in the 30 days before `generatedAt`. */
  last30Days: number;
  /** Copies seen listed in the 2 days before the latest hourly update. A copy sold since can still count. */
  listedNow: number;
  /** Copies by how many of the sticker they carry, 1 to 5, every count listed. */
  byCount: AppliedCount[];
  /** The 10 items with the most copies, most first. */
  topItems: AppliedItem[];
  /** Venues that listed or sold at least one of these copies. */
  markets: string[];
}

export interface AppliedCount {
  /** How many of the sticker the copy carries, 1 to 5; 5 also counts copies with more. */
  count: number;
  copies: number;
}

export interface AppliedItem {
  /** The item the sticker is applied to. Doppler phases fold into their finish. */
  marketHashName: string;
  copies: number;
  listedNow: number;
}

export interface AppliedWeek {
  /** Monday of the UTC week. */
  week: string;
  /** Non-souvenir copies first seen in the week. */
  newCopies: number;
  newSouvenirCopies: number;
  /** The week a source starts. It takes in copies that existed before, so it is not a count of new applications. */
  backlog: boolean;
}

export interface AppliedSeries {
  /** The first archived sale that names its stickers. Copies sold before it count in the first week. */
  start: string;
  /** The oldest listing sighting kept. Weeks before it count sold copies only. */
  listingsFrom: string | null;
  weeks: AppliedWeek[];
}

/** The loose sticker on cash marketplaces. */
export interface AppliedLooseSupply {
  /** Start of the latest settled UTC sampling hour. */
  asOf: IsoDateString;
  /** Loose copies listed: the sum of each market's highest count in the hour. Null without a current observation. */
  listingCount: number | null;
  markets: string[];
  /** Change in the listing count over 30 days, in percent, on markets comparable at both ends. */
  changePercent30Days: number | null;
}

/** `GET /v2/public/applied-stickers`. Counts update every hour. */
export interface AppliedStickerResponse {
  sticker: string;
  canonicalItemId: string;
  generatedAt: IsoDateString;
  /** What the counts mean. */
  counting: string;
  nonSouvenir: AppliedCounts;
  /** Souvenir items, which drop with their tournament stickers already applied. */
  souvenir: AppliedCounts;
  /** Copies by the week they were first seen. */
  firstSeenWeekly: AppliedSeries;
  /** Null when the supply read has no answer. */
  looseSupply: AppliedLooseSupply | null;
}

/**
 * `applied` on a `GET /v2/public/majors/{slug}` item: copies seen with that
 * sticker applied, as of the publication. Null for charms, viewer passes and
 * capsules, and when the counts were unavailable; absent from publications
 * before 2026-12-19.
 */
export interface MajorApplied {
  /** Non-souvenir copies ever seen. */
  copies: number;
  last30Days: number;
  /** Non-souvenir copies seen listed in the last 2 days. */
  listedNow: number;
  souvenirCopies: number;
}

/** One scrape band and sticker price band of `StickerScrapeResponse`. */
export interface StickerScrapeCell {
  /** The cell holds stickers with wear above this. */
  wearAbove: number;
  /** The cell holds stickers with wear up to and including this. */
  wearAtMost: number;
  /** The cell holds stickers whose loose price is at least this. */
  priceFromCents: Cents;
  /** The cell holds stickers whose loose price is below this. Null for the top band. */
  priceBelowCents: Cents | null;
  /**
   * The share of an intact sticker's value a sticker in this cell adds, 0 to 1:
   * `share` over `intactShare`. Sticker value uses it as a slot's `scrapeFactor`.
   */
  factor: number;
  /** Sales in the window in this cell, the holdout included. */
  sales: number;
  /** Of those, the sales on or after `holdoutFrom`. */
  holdoutSales: number;
  /** Median share of the stickers' value buyers paid over a plain copy of the skin. */
  share: number;
  /** The same median for intact stickers of the price band. */
  intactShare: number;
  /** One-sided Mann-Whitney p that the cell paid less than intact stickers of its price band, before `holdoutFrom`. */
  trainP: number;
  /** The same test on or after `holdoutFrom`. */
  holdoutP: number;
}

/**
 * `GET /v2/public/sticker-scrape`. Fitted once a UTC day. Before the first fit
 * `builtAt`, `from`, `to` and `holdoutFrom` are null and `cells` is empty.
 */
export interface StickerScrapeResponse {
  /** Changes when the bands, the sale rule or the test change. */
  methodVersion: number;
  builtAt: IsoDateString | null;
  /** First UTC sale day the fit read, `YYYY-MM-DD`. */
  from: string | null;
  /** The fit read sales before this UTC day. */
  to: string | null;
  /** First UTC day of the holdout, the last third of the window. */
  holdoutFrom: string | null;
  /** Sales with stickers, sticker wear and a share that the fit read. */
  sales: number;
  /** Of those, the sales with at least 80% of their sticker value in one cell, intact included. */
  cellSales: number;
  /** Published cells only. A scraped sticker outside them has `scrapeFactor` null. */
  cells: StickerScrapeCell[];
}
