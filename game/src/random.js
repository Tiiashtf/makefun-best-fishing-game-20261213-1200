// Seeded random source: ?seed=N makes a day repeatable (screenshots, play-tests).
export function makeRandom(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + next() * (b - a),
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    // Weighted pick over [{weight, ...}] rows.
    weighted(rows) {
      let total = 0;
      for (const r of rows) total += r.weight;
      let roll = next() * total;
      for (const r of rows) { roll -= r.weight; if (roll <= 0) return r; }
      return rows[rows.length - 1];
    },
  };
}

export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const n = Number(q.get('seed'));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : (Date.now() % 2147483647);
}
