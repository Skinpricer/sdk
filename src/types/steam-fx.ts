import type { IsoDateString } from "./shared";

/** The 39 currencies a Steam wallet can hold. */
export type SteamWalletCurrency =
  | "USD"
  | "GBP"
  | "EUR"
  | "CHF"
  | "RUB"
  | "PLN"
  | "BRL"
  | "JPY"
  | "NOK"
  | "IDR"
  | "MYR"
  | "PHP"
  | "SGD"
  | "THB"
  | "VND"
  | "KRW"
  | "TRY"
  | "UAH"
  | "MXN"
  | "CAD"
  | "AUD"
  | "NZD"
  | "CNY"
  | "INR"
  | "CLP"
  | "PEN"
  | "COP"
  | "ZAR"
  | "HKD"
  | "TWD"
  | "SAR"
  | "AED"
  | "ARS"
  | "ILS"
  | "KZT"
  | "KWD"
  | "QAR"
  | "CRC"
  | "UYU";

/** Units of each wallet currency per 1 USD. */
export type SteamFxRates = Record<SteamWalletCurrency, number>;

/** One set of rates Steam converted Community Market prices at. */
export interface SteamFxSet {
  /** When these rates were first seen in use. Steam switched to them after `changedAfter` and by this time. */
  effectiveAt: IsoDateString;
  /** When the previous rates were last seen in use. Null for the first set recorded. */
  changedAfter: IsoDateString | null;
  /** When these rates were last seen still in use. */
  confirmedAt: IsoDateString;
  /** The midpoint of `ratesLow` and `ratesHigh`. */
  rates: SteamFxRates;
  /** Steam's exact rate lies between `ratesLow` and `ratesHigh`. */
  ratesLow: SteamFxRates;
  ratesHigh: SteamFxRates;
}

/** `GET /v2/public/fx/steam`. */
export interface SteamFxCurrentResponse extends SteamFxSet {
  base: "USD";
  /** False when no read has confirmed these rates for 2 hours. The rates are still served. */
  fresh: boolean;
}

export interface SteamFxHistoryParams {
  /** Start of the range: a Date, a UTC date, or a date-time with Z or an offset. Defaults to 30 days before `to`. */
  from?: Date | string;
  /** End of the range, exclusive, in the same forms as `from`. Defaults to now, and a later `to` stops at now. A range covers at most 366 days. */
  to?: Date | string;
}

/** `GET /v2/public/fx/steam/history`. */
export interface SteamFxHistoryResponse {
  base: "USD";
  from: IsoDateString;
  /** Exclusive. */
  to: IsoDateString;
  /**
   * Oldest first. The first is the set in effect at `from`; each applies until
   * the next one's `effectiveAt`. Empty when `to` is before the first set recorded.
   */
  sets: SteamFxSet[];
}
