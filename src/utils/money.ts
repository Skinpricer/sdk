import type { Cents } from "../types/shared";

/**
 * Converts integer USD cents to a USD float. Only for USD: a converted amount is
 * in its currency's minor unit, so format it with `formatUsd` or divide by
 * `10 ** fx.minorUnitDigits`.
 */
export function centsToUsd(cents: Cents): number {
  return cents / 100;
}

export interface FormatUsdOptions {
  currency?: string;
  locale?: string;
}

/** Currencies the API counts in hundredths although `Intl` shows them without decimals. */
export const MINOR_UNIT_DIGITS_EXCEPTIONS: Readonly<Record<string, number>> = {
  COP: 2,
  HUF: 2,
  IDR: 2,
};

/** The number of decimal places of `currency` that an API amount is an integer of. */
export function minorUnitDigits(currency: string, locale = "en-US"): number {
  return (
    MINOR_UNIT_DIGITS_EXCEPTIONS[currency.toUpperCase()] ??
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits ??
    2
  );
}

/**
 * Formats an integer amount in the minor unit of `currency` (USD cents by default)
 * as a localized currency string, e.g. `1550` → `$15.50`, or `1500` with
 * `{ currency: "JPY" }` → `¥1,500`.
 */
export function formatUsd(
  cents: Cents,
  options: FormatUsdOptions = {},
): string {
  const { currency = "USD", locale = "en-US" } = options;
  const wholeUnits = currency.toUpperCase() in MINOR_UNIT_DIGITS_EXCEPTIONS;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    // Older ICU versions show these currencies with 2 decimals.
    ...(wholeUnits && { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
  }).format(cents / 10 ** minorUnitDigits(currency, locale));
}
