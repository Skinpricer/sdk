---
"@skinpricer/sdk": patch
---

`KNOWN_MARKETS` drops `steam-itemstore`. No pricing response names it as a market, and the API rejects `markets=steam-itemstore` with a 400. The Rust Item Store price is still on the NBBO `store` object. `KnownMarket` still accepts any string.
