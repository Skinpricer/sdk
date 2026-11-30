import { describe, expect, it } from "vitest";
import {
  MINOR_UNIT_DIGITS_EXCEPTIONS,
  centsToUsd,
  formatUsd,
  minorUnitDigits,
} from "../src/utils/money";
import type { Currency } from "../src/types/shared";
import { parseIsoDate } from "../src/utils/dates";
import { encodePathSegment, joinUrl } from "../src/utils/url";

describe("money", () => {
  it("converts cents to USD", () => {
    expect(centsToUsd(1550)).toBe(15.5);
    expect(centsToUsd(0)).toBe(0);
  });

  it("formats cents as currency", () => {
    expect(formatUsd(1550)).toBe("$15.50");
    expect(formatUsd(100000)).toBe("$1,000.00");
  });

  it("formats amounts in the minor unit of the currency", () => {
    expect(formatUsd(1500, { currency: "JPY" })).toBe("¥1,500");
    expect(formatUsd(1500, { currency: "KWD" })).toBe("KWD\u00a01.500");
    expect(formatUsd(1550, { currency: "EUR" })).toBe("€15.50");
    expect(formatUsd(150000, { currency: "IDR" })).toBe("IDR\u00a01,500");
    expect(formatUsd(150000, { currency: "idr" })).toBe("IDR\u00a01,500");
    expect(formatUsd(150000, { currency: "COP" })).toBe("COP\u00a01,500");
    expect(formatUsd(150000, { currency: "HUF" })).toBe("HUF\u00a01,500");
  });

  it("uses the API's minor unit digits for every currency", () => {
    const apiDigits: Record<Currency, number> = {
      USD: 2,
      EUR: 2,
      GBP: 2,
      CHF: 2,
      RUB: 2,
      PLN: 2,
      BRL: 2,
      JPY: 0,
      NOK: 2,
      IDR: 2,
      MYR: 2,
      PHP: 2,
      SGD: 2,
      THB: 2,
      VND: 0,
      KRW: 0,
      TRY: 2,
      UAH: 2,
      MXN: 2,
      CAD: 2,
      AUD: 2,
      NZD: 2,
      CNY: 2,
      INR: 2,
      CLP: 0,
      PEN: 2,
      COP: 2,
      ZAR: 2,
      HKD: 2,
      TWD: 2,
      SAR: 2,
      AED: 2,
      SEK: 2,
      ARS: 2,
      ILS: 2,
      BYN: 2,
      KZT: 2,
      KWD: 3,
      QAR: 2,
      CRC: 2,
      UYU: 2,
      BGN: 2,
      HRK: 2,
      CZK: 2,
      DKK: 2,
      HUF: 2,
      RON: 2,
    };
    for (const [currency, digits] of Object.entries(apiDigits)) {
      const intlDigits = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
      }).resolvedOptions().maximumFractionDigits;
      expect(minorUnitDigits(currency), currency).toBe(digits);
      expect(
        MINOR_UNIT_DIGITS_EXCEPTIONS[currency] ?? intlDigits,
        currency,
      ).toBe(digits);
    }
    for (const currency of Object.keys(MINOR_UNIT_DIGITS_EXCEPTIONS)) {
      expect(apiDigits, currency).toHaveProperty(currency);
    }
  });
});

describe("dates", () => {
  it("parses ISO strings to Date", () => {
    const date = parseIsoDate("2026-04-20T00:00:00.000Z");
    expect(date.getTime()).toBe(Date.parse("2026-04-20T00:00:00.000Z"));
  });
});

describe("url", () => {
  it("encodes path segments", () => {
    expect(encodePathSegment("AK-47 | Redline (Field-Tested)")).toBe(
      "AK-47%20%7C%20Redline%20(Field-Tested)",
    );
  });

  it("joins base url and path", () => {
    expect(joinUrl("https://x.com/v1", "/nbbo")).toBe("https://x.com/v1/nbbo");
    expect(joinUrl("https://x.com/v1", "nbbo")).toBe("https://x.com/v1/nbbo");
  });
});
