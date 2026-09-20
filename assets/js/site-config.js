// ============================================================
// SITE CONFIG — the one switch that matters
//
// FF_SHOP_OPEN = false  → "Harvest season" mode:
//   no prices, no cart, no checkout, no order-by-phone prompts.
//   The catalog shows as a coming-soon preview.
//
// FF_SHOP_OPEN = true   → full store: cart, checkout, prices.
//
// To reopen the shop: set this to true and bump the ?v= version
// in every HTML file, then deploy. That's the whole procedure.
// ============================================================
window.FF_SHOP_OPEN = false;

// ============================================================
// LIVE INVENTORY FEED — Tammi's Funny Farm Manager app
//
// Read-only, public, no login. Matches products by name, refreshes
// about once a minute. See assets/js/inventory.js for the fetch/
// match logic and shop.js for how it's applied to the catalog.
//
// FF_INVENTORY_STRICT = true  → a product not present in the feed
//   (or present with quantity 0) shows as Sold Out. This is exactly
//   what Tammi asked for, but it means EVERY product will show as
//   Sold Out until she has added it to her Manager app with stock.
//   Set to false to temporarily ignore the feed (e.g. while her app
//   is still empty) without touching any other code.
// ============================================================
window.FF_INVENTORY_FEED_URL = "https://funny-farm-voice-test.redtopatfunnyfarm.workers.dev/api/website-inventory";
window.FF_INVENTORY_STRICT = true;
