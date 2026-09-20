// ============================================================
// Live inventory feed — read-only client for Tammi's Funny Farm
// Manager app. Per her spec (Sept 2026):
//   - Match products by product name.
//   - Read on page load, refresh about once a minute.
//   - "quantity" = amount available for online purchase.
//   - Mark sold out/unavailable when quantity is 0 OR the product
//     is not included in the feed at all.
//   - Optional shipping-weight / package-dimension fields, for a
//     future USPS postage calculation — captured here, not yet
//     used anywhere (no live rate lookup exists yet).
//   - One-way only: this file never writes back to her app, never
//     auto-deducts. It just reads and reflects.
//
// This module does not render anything itself — it exposes
// window.FFInventory for shop.js to query.
// ============================================================
(function () {
  const FEED_URL = window.FF_INVENTORY_FEED_URL;
  const REFRESH_MS = 60000;

  function normalizeName(name) {
    return String(name || "")
      .toLowerCase()
      .replace(/[’'"“”]/g, "")
      .replace(/[—–-]/g, " ")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function toNumber(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  // Tammi's exact field names for weight/dimensions weren't in the spec
  // message, only described in prose. Try the likely variants; once we
  // see a real item we can trim this down to the one that's actually used.
  function pickWeightOz(item) {
    if (item.shipping_weight_oz != null) return toNumber(item.shipping_weight_oz);
    if (item.weight_oz != null) return toNumber(item.weight_oz);
    if (item.shipping_weight_lb != null) return toNumber(item.shipping_weight_lb) * 16;
    if (item.weight_lb != null) return toNumber(item.weight_lb) * 16;
    if (item.shipping_weight != null) return toNumber(item.shipping_weight);
    if (item.weight != null) return toNumber(item.weight);
    return null;
  }

  function pickDimensions(item) {
    const d = item.package_dimensions || item.dimensions;
    if (d && typeof d === "object") {
      return {
        length: toNumber(d.length ?? d.length_in ?? d.l),
        width: toNumber(d.width ?? d.width_in ?? d.w),
        height: toNumber(d.height ?? d.height_in ?? d.h)
      };
    }
    if (item.length_in != null || item.width_in != null || item.height_in != null) {
      return { length: toNumber(item.length_in), width: toNumber(item.width_in), height: toNumber(item.height_in) };
    }
    return null;
  }

  const FFInventory = {
    byNormalizedName: new Map(),
    lastUpdated: null, // stays null until a fetch has ever succeeded
    lastError: null,

    // True only if we've never gotten a successful response from the
    // feed — used to fail OPEN (don't block sales) on a genuine outage,
    // as opposed to a confirmed-empty feed, which fails per Tammi's spec.
    get neverLoaded() {
      return this.lastUpdated === null;
    },

    lookup(name) {
      const key = normalizeName(name);
      if (this.byNormalizedName.has(key)) {
        return this.byNormalizedName.get(key);
      }
      for (const [feedKey, value] of this.byNormalizedName) {
        if (feedKey.includes(key) || key.includes(feedKey)) {
          return value;
        }
      }
      return null;
    },

    async refresh() {
      if (!FEED_URL) {
        return;
      }
      try {
        const response = await fetch(FEED_URL, { cache: "no-store" });
        if (!response.ok) {
          throw new Error("HTTP " + response.status);
        }
        const data = await response.json();
        const map = new Map();
        (data.items || []).forEach((item) => {
          const name = item.name || item.product_name || item.title;
          if (!name) {
            return;
          }
          map.set(normalizeName(name), {
            name,
            quantity: toNumber(item.quantity),
            weightOz: pickWeightOz(item),
            dimensions: pickDimensions(item)
          });
        });
        this.byNormalizedName = map;
        this.lastUpdated = data.updated_at || new Date().toISOString();
        this.lastError = null;
      } catch (error) {
        this.lastError = error.message;
        console.warn("[inventory] feed refresh failed, keeping last known state:", error.message);
      }
      document.dispatchEvent(new CustomEvent("ff-inventory-updated"));
    },

    start() {
      this.refresh();
      setInterval(() => this.refresh(), REFRESH_MS);
    }
  };

  window.FFInventory = FFInventory;
  FFInventory.start();
})();
