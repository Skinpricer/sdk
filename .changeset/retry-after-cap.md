---
"@skinpricer/sdk": patch
---

A 429 or 503 whose `Retry-After` exceeds `retry.maxDelayMs` is no longer retried early: the request fails at once instead of after up to `maxRetries` attempts that would be refused again. A `Retry-After` within `maxDelayMs` is still waited for, and backoff without `Retry-After` is unchanged. With `autoThrottle: true`, a retry also waits for the rate-limit window a 429 reported. Error `name` values such as `"RateLimitError"` survive minification. A 403 is a `FeatureNotAvailableError` only when its `code` is `FEATURE_NOT_AVAILABLE` or it is the API's plan feature gate; other 403s whose message mentions a plan or feature are a `PermissionError`.
