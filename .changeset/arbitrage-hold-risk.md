---
"@skinpricer/sdk": minor
---

`arbitrage.opportunities()` accepts `sort: "riskAdjusted"` and `minRiskAdjustedSpreadBps` (-20000 to 20000). Each `ArbitrageOpportunity` adds `holdDays`, the days a purchase is held before it can be sent to the sell market, `holdRiskBps`, the item's 95% 7-day historical value at risk, `holdRiskBasis`, `holdRiskReason` and `riskAdjustedNetSpreadBps`, which is `netSpreadBps` minus `holdRiskBps` and can be negative. The risk fields are null when the item has no risk data, and `holdRiskReason` (`no_card`, `no_var` or `unavailable`) says why. `ArbitrageOpportunitiesResponse` adds `holdRiskModel`. All new fields are optional, so responses without them still type-check. New exported types: `ArbitrageHoldRiskModel`, `ArbitrageHoldRiskBasis` and `ArbitrageHoldRiskReason`.
