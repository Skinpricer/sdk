# skinpricer

## Unreleased

- First release: sync and async clients for every route of `@skinpricer/sdk`, typed responses, conditional reads, the price change feed mirror, and retries that honour `Retry-After`.
- A 403 raises `FeatureNotAvailableError` only when its code is `FEATURE_NOT_AVAILABLE`. Older plan gate responses with code `FORBIDDEN` raise `PermissionDeniedError`.
