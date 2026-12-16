// Shared by the file:// preview and Node tests. Probabilities are per kill.
(function (target) {
  function groups(drops) {
    const pools = new Map();
    for (const row of drops) {
      const key = row.exclusiveGroup ?? row;
      if (!pools.has(key)) pools.set(key, []);
      pools.get(key).push(row);
    }
    return [...pools.values()].map(rows => {
      let end = 0;
      const bands = rows.map(row => {
        const ticks = Math.round(row.chance * 10000);
        if (!Number.isInteger(ticks) || ticks <= 0 || Math.abs(ticks / 10000 - row.chance) > 1e-12)
          throw Error('Invalid chance');
        end += ticks;
        return {row, end};
      });
      if (end > 10000) throw Error('Pool overflow');
      return {bands, end};
    });
  }
  function roller(drops) {
    const pools = groups(drops);
    return (random = Math.random) => {
      const found = [];
      for (const {bands} of pools) {
        const tick = Math.floor(random() * 10000);
        const match = bands.find(band => tick < band.end);
        if (match) found.push(match.row);
      }
      return found;
    };
  }
  function economy(drops) {
    const empty = groups(drops).reduce((p,g) => p * (1 - g.end / 10000), 1);
    const value = row => row.sellPrice * row.chance * (row.min + row.max) / 2;
    const total = rows => rows.reduce((s,r) => s + value(r), 0);
    return {empty, expected:total(drops), regular:total(drops.filter(r => !['equipment','mapRare'].includes(r.pool)))};
  }
  target.HollowLoot = {roller, economy};
})(globalThis);
