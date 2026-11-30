---
"@skinpricer/sdk": patch
---

`formatUsd` shows IDR, COP and HUF amounts without decimals on every Node.js version, for example `formatUsd(150000, { currency: "IDR" })` → `IDR 1,500`. Node.js 18 and 20 ship an older ICU that showed them with 2 decimals (`IDR 1,500.00`). The amount is still divided by 100, the minor unit the API reports for these currencies.
