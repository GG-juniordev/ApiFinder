// Creates (or updates) the Stripe products and prices API Finder sells.
//
// Prices are found by lookup key (apifinder_<plan>_<cycle>), so the app needs
// no price ids in env. Safe to re-run: existing prices are reused, and a
// price whose amount changed is replaced (the lookup key moves to the new
// one; existing subscribers keep their old price until changed).
//
// Usage:
//   pnpm stripe:setup          # test mode (sk_test_… key) only
//   pnpm stripe:setup --live   # explicitly allow a live key
//
// Amounts must match lib/pricing.ts (priceFor): checkout refuses a mismatch.
import process from "node:process"

import dotenv from "dotenv"
import Stripe from "stripe"

dotenv.config({ path: ".env.local", quiet: true })

/**
 * Whole USD. Yearly = round(monthly × 0.75) × 12 (YEARLY_DISCOUNT = 0.25).
 *
 * taxCode: Stripe product tax code. Required when Managed Payments (Stripe
 * as merchant of record, on by default for new accounts) is enabled, and
 * used by Stripe Tax either way. SaaS: txcd_10103000 = personal use,
 * txcd_10103001 = business use.
 */
const CATALOG = [
  {
    plan: "pro",
    name: "API Finder Pro Developer",
    monthly: 12,
    yearly: 108,
    taxCode: "txcd_10103000",
  },
  {
    plan: "team",
    name: "API Finder Team",
    monthly: 39,
    yearly: 348,
    taxCode: "txcd_10103001",
  },
]

const key = process.env.STRIPE_SECRET_KEY
if (!key) {
  console.error("STRIPE_SECRET_KEY is not set in .env.local")
  process.exit(1)
}
const live = key.startsWith("sk_live_") || key.startsWith("rk_live_")
if (live && !process.argv.includes("--live")) {
  console.error(
    "Refusing to run with a LIVE Stripe key. Use a test key (sk_test_…) for development,\n" +
      "or pass --live if you really mean to create live products."
  )
  process.exit(1)
}

const stripe = new Stripe(key)

async function findProduct(plan) {
  for await (const product of stripe.products.list({ active: true, limit: 100 })) {
    if (product.metadata?.apifinder_plan === plan) return product
  }
  return null
}

for (const entry of CATALOG) {
  let product = await findProduct(entry.plan)
  if (!product) {
    product = await stripe.products.create({
      name: entry.name,
      tax_code: entry.taxCode,
      metadata: { apifinder_plan: entry.plan },
    })
    console.log(`+ product ${product.id} (${entry.name})`)
  } else if (
    (typeof product.tax_code === "string" ? product.tax_code : product.tax_code?.id) !==
    entry.taxCode
  ) {
    // Products created before tax codes were set: Checkout rejects them
    // under Managed Payments ("the product tax code is missing").
    product = await stripe.products.update(product.id, { tax_code: entry.taxCode })
    console.log(`~ product ${product.id} (${entry.name}): tax code ${entry.taxCode}`)
  } else {
    console.log(`= product ${product.id} (${entry.name})`)
  }

  for (const [cycle, interval, dollars] of [
    ["monthly", "month", entry.monthly],
    ["yearly", "year", entry.yearly],
  ]) {
    const lookupKey = `apifinder_${entry.plan}_${cycle}`
    const amount = dollars * 100
    const { data } = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 })
    const existing = data[0]

    if (
      existing &&
      existing.unit_amount === amount &&
      existing.currency === "usd" &&
      existing.recurring?.interval === interval
    ) {
      console.log(`  = ${lookupKey}: ${existing.id} ($${dollars}/${interval})`)
      continue
    }

    const price = await stripe.prices.create({
      product: product.id,
      currency: "usd",
      unit_amount: amount,
      recurring: { interval },
      lookup_key: lookupKey,
      transfer_lookup_key: true,
      metadata: { apifinder_plan: entry.plan, apifinder_cycle: cycle },
    })
    if (existing) await stripe.prices.update(existing.id, { active: false })
    console.log(`  + ${lookupKey}: ${price.id} ($${dollars}/${interval})`)
  }
}

console.log(`\nDone (${live ? "LIVE" : "test"} mode).`)
