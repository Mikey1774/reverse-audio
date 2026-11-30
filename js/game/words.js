// Picking secret words without repeats.
const key = (category, text) => `${category}:${text}`;

/**
 * Picks a random unused word from the chosen categories. If every word in
 * those categories has been used, forgets their history and starts over.
 * Does not mark the word as used: call markUsed once the turn is scored.
 */
export function pickWord(categoryIds, lists, used, rng = Math.random) {
  const all = [];
  for (const id of categoryIds) {
    const list = lists[id];
    if (!list) continue;
    for (const w of list.words) all.push({ ...w, category: id });
  }
  if (all.length === 0) throw new Error('No words in the chosen topics');
  let pool = all.filter((w) => !used.has(key(w.category, w.text)));
  if (pool.length === 0) {
    const prefixes = categoryIds.map((id) => `${id}:`);
    for (const k of [...used]) if (prefixes.some((p) => k.startsWith(p))) used.delete(k);
    pool = all;
  }
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

export function markUsed(used, word) {
  used.add(key(word.category, word.text));
}

/** Loads words/index.json and every category file it lists. */
export async function loadCategories(fetchFn = fetch, base = './words/') {
  const index = await (await fetchFn(`${base}index.json`)).json();
  const files = await Promise.all(index.map((c) => fetchFn(`${base}${c.id}.json`).then((r) => r.json())));
  const lists = {};
  for (const f of files) lists[f.id] = f;
  return { index, lists };
}
