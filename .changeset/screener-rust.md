---
"@skinpricer/sdk": minor
---

`screener.list()` and `screener.listEach()` accept `game: "rust"`, and `ScreenerParams.game` and `ScreenerResponse.game` are now `Game`. Rust rows have sales, supply and risk; their `sellSpeed`, `move1d`, `move7d` and `rent` are null, and `ScreenerMissing.reason` adds `not_for_game` for them. Rust rows have `exterior: "NOT_APPLICABLE"` and null `weaponName` and `rarity`. CS2 responses never carry `not_for_game`.
