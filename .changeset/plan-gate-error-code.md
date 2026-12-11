---
"@skinpricer/sdk": minor
---

A 403 raises `FeatureNotAvailableError` only when its code is `FEATURE_NOT_AVAILABLE`. Older plan gate responses with code `FORBIDDEN` now raise `PermissionError`.
