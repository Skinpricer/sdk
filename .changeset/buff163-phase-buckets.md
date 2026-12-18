---
"@skinpricer/sdk": patch
---

With `attributes` including `phase`, `buff163.latest()`, `buff163.history()`, `attributePrices.latest()` and `attributePrices.history()` return BUFF163 Doppler and Gamma Doppler phase buckets on the phase-named item, such as `★ Karambit | Doppler (Factory New) - Phase 2`, not on the base item as on DMarket. These buckets report `attributeType: "phase"`, `attributeTypes` with `phase` and `tag`, the phase as `dimensions.variant` (`"Phase 2"`) and BUFF's own tag name in `dimensions.sourceTagName`. Tag and float reads return them as tag buckets, as before.
