---
"@skinpricer/sdk": minor
---

The client warns once per deprecated API feature and process when a response carries a `Deprecation` header, with the `Sunset` date and the `rel="deprecation"` link resolved against `baseUrl`. The warning goes to `console.warn` unless `hooks.onDeprecation` is set, which receives a `DeprecationHookContext` with `method`, `url`, `deprecation`, `sunset` and `link`. `arbitrage.opportunities()` sends the deprecated `minNotional` option as `minNotionalCents`, which takes the same integer USD cents, and ignores it when `minNotionalCents` is set. The API stops accepting `minNotional` from 2027-02-17. New exported type: `DeprecationHookContext`.
