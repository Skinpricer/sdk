# skinpricer

## Unreleased

- Add `prices.daily(game=, date=, if_none_match=)` for `GET /v2/prices/daily`, which returns one closed UTC day's closing quotes file as `{etag, version, final, rows}`, and `prices.daily_days(game=, from_=, to=, if_none_match=)` for `GET /v2/prices/daily/days`, which lists the days with a file and each file's `version`.
- First release: sync and async clients for every route of `@skinpricer/sdk`, typed responses, conditional reads, the price change feed mirror, and retries that honour `Retry-After`.
- A 403 raises `FeatureNotAvailableError` only when its code is `FEATURE_NOT_AVAILABLE`. Older plan gate responses with code `FORBIDDEN` raise `PermissionDeniedError`.
