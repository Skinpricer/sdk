import { SkinpricerClient, formatUsd, type CopyInput } from "../src";

const stock: CopyInput[] = [
  {
    item: "AK-47 | Redline (Field-Tested)",
    float: 0.1523,
    paintSeed: 661,
    reference: "shelf-a1",
  },
  {
    item: "★ Karambit | Doppler (Factory New)",
    float: 0.0123,
    phase: "Phase 2",
    reference: "shelf-a2",
  },
  { item: "AWP | Asiimov (Field-Tested)", reference: "shelf-b1" },
];

async function main(): Promise<void> {
  const client = new SkinpricerClient({
    apiKey: process.env.SKINPRICER_API_KEY ?? "sk_test_replace_me",
  });

  const { results } = await client.inventory.valueCopies(stock);

  for (const result of results) {
    if (result.error !== null) {
      console.log(`${result.reference}: ${result.error.message}`);
      continue;
    }
    const { copy } = result;
    const cents = (value: number | null | undefined) =>
      value == null ? "n/a" : formatUsd(value);
    console.log(`${result.reference}: ${copy.marketHashName}`);
    console.log(`  cash out: ${cents(copy.cashOut?.netCents)}`);
    console.log(`  plain price: ${cents(copy.plainPriceCents)}`);
    // Two estimates of the same copy: show both, never their sum.
    console.log(
      `  float premium: ${cents(copy.floatPremium?.attributePremiumCents)}` +
        (copy.floatPremiumReason ? ` (${copy.floatPremiumReason})` : ""),
    );
    console.log(
      `  seed premium: ${cents(copy.seedPremium?.attributePremiumCents)}` +
        (copy.seedPremiumReason ? ` (${copy.seedPremiumReason})` : ""),
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
