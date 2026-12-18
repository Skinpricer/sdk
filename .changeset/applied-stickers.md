---
"@skinpricer/sdk": minor
---

Add `stickers.applied(sticker)` for the keyless `GET /v2/public/applied-stickers`, which counts the CS2 copies seen with one sticker applied. It counts copies ever seen, seen in the last 30 days and listed now, with souvenir items apart. It also breaks them down by how many of the sticker a copy carries, by the 10 items it sits on most and by the week each was first seen, and gives the loose sticker's cash listings. The counts are a lower bound, not the number applied in the game. Add `MajorApplied`, the `applied` totals on each sticker of a `GET /v2/public/majors/{slug}` item, null for charms, viewer passes and capsules. New exported types: `StickersResource`, `AppliedStickerResponse`, `AppliedCounts`, `AppliedCount`, `AppliedItem`, `AppliedSeries`, `AppliedWeek`, `AppliedLooseSupply` and `MajorApplied`.
