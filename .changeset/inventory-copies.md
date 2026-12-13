---
"@skinpricer/sdk": minor
---

Add `client.inventory.valueCopies()` for `POST /v2/inventory/copies`, which prices up to 200 exact CS2 copies by float, paint seed and Doppler phase. Each result is either the priced copy or that entry's error. A copy's `seedPremium` names the sales its fit read in `source`: `dmarket_sell_listing` or `dmarket_csfloat_sell_listing`. New exported types include `CopyInput`, `CopyValuationResponse`, `CopyValuationResult`, `ValuedCopy`, `CopyValuationError`, `SeedInventoryPremium` and `SeedPremiumSource`.
