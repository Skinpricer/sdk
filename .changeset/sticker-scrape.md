---
"@skinpricer/sdk": minor
---

Add `stickers.scrape()`, which reads the keyless `GET /v2/public/sticker-scrape`, the table of what a scraped CS2 sticker keeps of its value, by scrape band and the loose sticker's price band, fitted once a day from sales. Before the first fit its dates are null and `cells` is empty. `ListingStickerValue` adds `scrapeAdjustedTotalCents`, the total with each priced slot at its price times its `scrapeFactor`, and `ListingStickerSlotValue` adds `scrapeFactor`, 1 for an unscraped sticker and null when no published cell covers the slot. Both are optional, so responses without them still type-check. New exported types: `StickerScrapeResponse` and `StickerScrapeCell`.
