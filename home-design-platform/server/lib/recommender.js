/**
 * Budget-aware room recommender.
 *
 * This is a deterministic scoring/allocation algorithm over the product
 * catalog (not a call to an external LLM — there's no AI API key wired into
 * this project). It:
 *   1. Fills "required" furniture slots for the room type with the cheapest
 *      in-budget, in-stock, style-matching option.
 *   2. Fills "optional" slots in priority order while budget remains.
 *   3. Spends any leftover budget upgrading picks to higher-rated
 *      alternatives in the same subcategory.
 *
 * See README.md "Swapping in a real AI model" for how to plug an LLM in
 * later (e.g. to turn the structured picks into natural-language copy, or
 * to re-rank candidates) without changing this allocation logic.
 */

const ROOM_PLANS = {
  bedroom: {
    required: [{ category: 'beds' }],
    optional: [
      { category: 'tables', subcategory: 'Nightstand' },
      { category: 'cabinets', subcategory: 'Wardrobe' },
      { category: 'lamps', subcategory: 'Table Lamp' },
      { category: 'mirrors', subcategory: 'Full-Length Mirror' },
      { category: 'electronics', subcategory: 'TV (Smart)' },
    ],
  },
  'living-room': {
    required: [{ category: 'furniture', subcategory: 'Sofa' }],
    optional: [
      { category: 'tables', subcategory: 'Coffee Table' },
      { category: 'cabinets', subcategory: 'TV Cabinet' },
      { category: 'lamps', subcategory: 'Floor Lamp' },
      { category: 'electronics', subcategory: 'TV (Smart)' },
      { category: 'furniture', subcategory: 'Armchair' },
      { category: 'mirrors', subcategory: 'Wall Mirror' },
      { category: 'electronics', subcategory: 'Soundbar' },
    ],
  },
  'dining-room': {
    required: [{ category: 'tables', subcategory: 'Dining Table' }],
    optional: [
      { category: 'furniture', subcategory: 'Dining Bench' },
      { category: 'cabinets', subcategory: 'Sideboard' },
      { category: 'lamps', subcategory: 'Pendant Lamp' },
    ],
  },
  office: {
    required: [],
    optional: [
      { category: 'furniture', subcategory: 'Bookshelf' },
      { category: 'tables', subcategory: 'Side Table' },
      { category: 'lamps', subcategory: 'Floor Lamp' },
      { category: 'cabinets', subcategory: 'Storage Cabinet' },
      { category: 'electronics', subcategory: 'Smart Speaker' },
    ],
  },
  entryway: {
    required: [],
    optional: [
      { category: 'tables', subcategory: 'Console Table' },
      { category: 'mirrors', subcategory: 'Wall Mirror' },
      { category: 'cabinets', subcategory: 'Storage Cabinet' },
    ],
  },
};

function matchesSlot(product, slot) {
  if (product.category !== slot.category) return false;
  if (slot.subcategory && product.subcategory !== slot.subcategory) return false;
  return true;
}

function candidatesForSlot(products, slot, roomType, style) {
  let pool = products.filter(
    (p) => matchesSlot(p, slot) && p.inStock && p.roomTypes.includes(roomType)
  );
  if (style) {
    const styled = pool.filter((p) => p.style.includes(style));
    if (styled.length) pool = styled;
  }
  return pool;
}

function cheapest(pool) {
  return pool.slice().sort((a, b) => a.price - b.price)[0];
}

function bestRated(pool, maxPrice) {
  return pool
    .filter((p) => p.price <= maxPrice)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.price - b.price)[0];
}

function alternativesFor(products, chosen, roomType, limit = 3) {
  const slot = { category: chosen.category, subcategory: chosen.subcategory };
  return candidatesForSlot(products, slot, roomType, null)
    .filter((p) => p.id !== chosen.id)
    .sort((a, b) => a.price - b.price)
    .slice(0, limit)
    .map((p) => ({
      id: p.id,
      name: p.name,
      store: p.store,
      price: p.price,
      rating: p.rating,
      sizes: p.sizes,
      colors: p.colors,
    }));
}

function recommend(products, { budget, roomType, style, mustHaveCategories = [] }) {
  const plan = ROOM_PLANS[roomType] || { required: [], optional: [] };
  const extraRequired = mustHaveCategories
    .filter((c) => !plan.required.some((s) => s.category === c))
    .map((c) => ({ category: c }));

  const chosen = [];
  const usedIds = new Set();
  let remaining = budget;
  const skipped = [];

  for (const slot of [...plan.required, ...extraRequired]) {
    const pool = candidatesForSlot(products, slot, roomType, style).filter(
      (p) => !usedIds.has(p.id)
    );
    const pick = cheapest(pool.filter((p) => p.price <= remaining)) || cheapest(pool);
    if (!pick) {
      skipped.push({ slot, reason: 'no matching product in catalog' });
      continue;
    }
    if (pick.price > remaining) {
      skipped.push({ slot, reason: 'cheapest option exceeds remaining budget', wouldCost: pick.price });
      continue;
    }
    chosen.push(pick);
    usedIds.add(pick.id);
    remaining -= pick.price;
  }

  for (const slot of plan.optional) {
    if (remaining <= 0) break;
    const pool = candidatesForSlot(products, slot, roomType, style).filter(
      (p) => !usedIds.has(p.id)
    );
    const pick = bestRated(pool, remaining);
    if (!pick) continue;
    chosen.push(pick);
    usedIds.add(pick.id);
    remaining -= pick.price;
  }

  // Spend leftover budget upgrading required picks to higher-rated alternatives.
  let improved = true;
  while (improved && remaining > 0) {
    improved = false;
    for (let i = 0; i < chosen.length; i++) {
      const current = chosen[i];
      const slot = { category: current.category, subcategory: current.subcategory };
      const pool = candidatesForSlot(products, slot, roomType, style).filter(
        (p) => !usedIds.has(p.id)
      );
      const upgrade = pool
        .filter((p) => p.price - current.price <= remaining && (p.rating || 0) > (current.rating || 0))
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
      if (upgrade) {
        remaining -= upgrade.price - current.price;
        usedIds.delete(current.id);
        usedIds.add(upgrade.id);
        chosen[i] = upgrade;
        improved = true;
        break;
      }
    }
  }

  const totalPrice = chosen.reduce((sum, p) => sum + p.price, 0);

  const items = chosen.map((p) => ({
    id: p.id,
    name: p.name,
    store: p.store,
    category: p.category,
    subcategory: p.subcategory,
    price: p.price,
    rating: p.rating,
    sizes: p.sizes,
    colors: p.colors,
    defaultSize: p.sizes[0],
    defaultColor: p.colors[0],
    image: p.image,
    alternatives: alternativesFor(products, p, roomType),
  }));

  const reasoning = buildReasoning({ roomType, budget, totalPrice, items, skipped, style });

  return {
    roomType,
    budget,
    totalPrice,
    remainingBudget: Math.max(0, budget - totalPrice),
    overBudget: totalPrice > budget,
    items,
    skipped,
    reasoning,
  };
}

function buildReasoning({ roomType, budget, totalPrice, items, skipped, style }) {
  const lines = [];
  lines.push(
    `For a ${roomType.replace('-', ' ')} with a $${budget.toLocaleString()} budget${style ? ` in a ${style} style` : ''}, we picked ${items.length} item(s) totaling $${totalPrice.toLocaleString()}.`
  );
  const required = items.filter((i, idx) => idx < items.length);
  if (items.length) {
    lines.push(
      `Priority order: ${items.map((i) => i.subcategory).join(', ')} — required pieces were sourced first, then remaining budget filled in optional pieces and upgrades.`
    );
  }
  if (skipped.length) {
    lines.push(
      `Couldn't fit: ${skipped.map((s) => s.slot.subcategory || s.slot.category).join(', ')} within the remaining budget — increase your budget or swap an existing pick for a cheaper alternative to make room.`
    );
  }
  return lines.join(' ');
}

module.exports = { recommend, ROOM_PLANS };
