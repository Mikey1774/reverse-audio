// Checks for the setup screens. The draft is what the player screen edits.
const named = (list) => list.map((n) => n.trim()).filter(Boolean);

/** Returns a plain-English problem with the player list, or null if it's fine. */
export function playersProblem(draft) {
  const players = named(draft.players);
  const guesser = draft.guesserOn ? draft.guesserName.trim() : '';
  if (draft.guesserOn && !guesser) return "Type the guesser's name";
  const min = draft.guesserOn ? 1 : 2;
  if (players.length < min) return min === 1 ? 'Add at least 1 player' : 'Add at least 2 players';
  const all = [...players, ...(guesser ? [guesser] : [])].map((n) => n.toLowerCase());
  if (new Set(all).size !== all.length) return 'Two people have the same name';
  return null;
}

export function toSettings(draft) {
  return {
    players: named(draft.players),
    fullTimeGuesser: draft.guesserOn ? draft.guesserName.trim() : null,
    wordMode: draft.wordMode,
    categories: [...draft.categories],
    rounds: draft.rounds,
  };
}
