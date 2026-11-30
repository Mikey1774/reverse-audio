// Fair guesser rotation: whoever has guessed least, nearest after the player.
export function pickGuesser(activeIds, currentId, counts) {
  const start = activeIds.indexOf(currentId);
  const cyclic = [];
  for (let i = 1; i <= activeIds.length; i++) {
    const id = activeIds[(start + i) % activeIds.length];
    if (id !== currentId) cyclic.push(id);
  }
  let best = cyclic[0];
  for (const id of cyclic) if ((counts[id] || 0) < (counts[best] || 0)) best = id;
  return best;
}
