import { SkinpricerClient } from "../src";

const apiKey = process.env.SKINPRICER_API_KEY;
if (!apiKey) throw new Error("Set SKINPRICER_API_KEY to read the snapshot.");

const client = new SkinpricerClient({
  apiKey,
  retry: false,
  timeoutMs: 120_000,
});
const { items } = await client.buff163.latestAll();

for (const item of items) {
  for (const bucket of item.buckets) {
    const range = bucket.dimensions.float;
    if (!range) continue;

    console.log({
      item: item.marketHashName,
      float: range,
      askFen: bucket.askOriginalPriceCents ?? null,
      bidFen: bucket.bidOriginalPriceCents ?? null,
      avgAskFen: bucket.avgAskOriginalPriceCents ?? null,
      avgAskUsdCents: bucket.avgAskCents ?? null,
    });
  }
}
