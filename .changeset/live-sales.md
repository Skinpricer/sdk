---
"@skinpricer/sdk": minor
---

Add `sales.changes()` for one page of `GET /v2/sales/stream/changes` and `sales.poll()` to follow the cursor until caught up. On Pro and Enterprise, `sales.stream()` follows `/v2/sales/stream` over WebSocket, resumes after a disconnect and starts with new sales after a reset. `SalesStreamChangesResponse` and `SalesStreamMessage` share the same `SalesStreamSale` type.
