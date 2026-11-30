---
"@skinpricer/sdk": patch
---

`LatestPricesMirror.stream()` retries a snapshot that fails to load after a reset, with the same backoff and 10-attempt limit as opening the stream, and waits for `Retry-After` when the error carries one. It used to reject on the first failure. A 4xx other than 408 and 429 still rejects at once. `apply()` checks every change of a link before changing the copy, so a link that names an item the copy does not hold throws and leaves the copy as it was.
