---
"@skinpricer/sdk": patch
---

`prices.rolling()` and `sales.daily()` decode the file one gzip member at a time and parse each line as it is decompressed, instead of holding the decompressed body, its text and every line at once. Peak memory while reading a file drops to about the size of the returned rows. Rows, errors and return types are unchanged. An abort is now noticed between members and while a member decodes, not only at the end.
