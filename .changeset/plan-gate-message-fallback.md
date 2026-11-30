---
"@skinpricer/sdk": patch
---

Deprecated: a 403 with code `FORBIDDEN` whose message says the plan "does not include access to this feature" is still a `FeatureNotAvailableError`, through 0.7.x. 0.8.0 removes this message match. The API now sends `FEATURE_NOT_AVAILABLE` for every plan gate, including the Pro or Enterprise gate on sales history, and that code alone will decide the class. Code that checks `instanceof FeatureNotAvailableError` or `code === "FEATURE_NOT_AVAILABLE"` needs no change.
