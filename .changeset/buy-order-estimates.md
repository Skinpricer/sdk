---
"@skinpricer/sdk": minor
---

`LiquidityResponse`, from `liquidity.get()` and each `liquidity.batch()` result, adds the optional `buyOrderEstimates`: for CS2, how likely a buy order one cent above each market's best bid is to fill within 1 and 24 hours, from sale history alone. DMarket gives an `estimate`; Steam Community Market gives an `upper_bound`. Each entry is a union on `available`: an available estimate carries `fillProbability`, `evidence`, `confidence` and its cohort's `calibration`, and an unavailable one carries `reason`. The field is absent when the API has no estimates to serve, and always absent for Rust. New exported types: `BuyOrderEstimate`, `AvailableBuyOrderEstimate`, `UnavailableBuyOrderEstimate`, `BuyOrderEstimateMarket`, `BuyOrderEstimateKind`, `BuyOrderEstimateUnavailableReason`, `BuyOrderCohort`, `BuyOrderCalibration`, `BuyOrderEvidence` and `BuyOrderFillProbability`.
