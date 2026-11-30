---
"@skinpricer/sdk": patch
---

`formatUsd(amount, { currency })` divides a converted amount by its currency's minor unit, the same `minorUnitDigits` the API reports in `fx`. It used to divide by 100 for every currency, so `formatUsd(1500, { currency: "JPY" })` printed `¥15` instead of `¥1,500`, and KWD amounts came out 10 times too small. USD and other 2-digit currencies format as before. `centsToUsd` stays USD only.
