// Static preview fixtures from Blackwell-cc/MMORPG f132d60, packages/shared/src/{protocol,services}.ts
// and data/{items,npcs,shop}.ts. Only the sample stock, wallet balance and request/stack IDs are invented.
export const jellyId = 'mat.slime-jelly';
export const coinId = 'currency.coin';
export const jellyName = 'เยลลี่สไลม์';
export const buyer = { id: 'town-buyer', name: 'ร้านรับซื้อ', x: 5800, y: 1710, range: 140 };

export const interaction = {
  requestId: 'preview-open',
  targetId: buyer.id,
  kind: 'shop',
  lines: [],
  shop: {
    npcId: buyer.id,
    offers: [{ itemTypeId: jellyId, price: 2 }], // SELL_PRICES at f132d60, pending owner approval.
  },
};

export const initialInventory = {
  stacks: [
    { stackId: 'wallet', itemTypeId: coinId, qty: 48 },
    { stackId: 'preview-jelly', itemTypeId: jellyId, qty: 12 },
  ],
};

// One simulated SellResult per call. TownRoom owns proximity, persistence and replay handling in game.
export function sampleResult(request, inventory, failure = null) {
  const { requestId, npcId, itemTypeId, qty } = request;
  const stacks = inventory.stacks.map((stack) => ({ ...stack }));
  const fail = (reason) => ({
    requestId,
    ok: false,
    reason,
    itemTypeId: typeof itemTypeId === 'string' ? itemTypeId.slice(0, 64) : '',
    qty: Number.isFinite(qty) ? qty : 0,
    coinsGained: 0,
    inventory: { stacks },
  });
  if (failure) return fail(failure);
  if (npcId !== interaction.shop.npcId) return fail('not-shop');
  const offer = interaction.shop.offers.find((item) => item.itemTypeId === itemTypeId);
  if (!offer) return fail('not-sellable');
  if (!Number.isSafeInteger(qty) || qty < 1) return fail('bad-qty');

  // The v3 ledger consumes smaller stacks first, then older stacks in snapshot order.
  const selected = stacks.filter((stack) => stack.itemTypeId === itemTypeId).sort((a, b) => a.qty - b.qty);
  if (selected.reduce((sum, stack) => sum + stack.qty, 0) < qty) return fail('not-enough');
  let remaining = qty;
  for (const stack of selected) {
    const take = Math.min(remaining, stack.qty);
    stack.qty -= take;
    remaining -= take;
    if (!remaining) break;
  }
  const coinsGained = qty * offer.price;
  const wallet = stacks.find((stack) => stack.itemTypeId === coinId);
  if (wallet) wallet.qty += coinsGained;
  else stacks.unshift({ stackId: 'wallet', itemTypeId: coinId, qty: coinsGained });
  return {
    requestId,
    ok: true,
    itemTypeId,
    qty,
    coinsGained,
    inventory: { stacks: stacks.filter((stack) => stack.qty > 0) },
  };
}
