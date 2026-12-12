---
"@skinpricer/sdk": minor
---

Add `client.inventory.valueCopies()` for `POST /v2/inventory/copies`, which prices up to 200 exact CS2 copies by float, paint seed and Doppler phase. Each result is either the priced copy or that entry's error. New exported types include `CopyInput`, `CopyValuationResponse`, `CopyValuationResult`, `ValuedCopy` and `CopyValuationError`.
