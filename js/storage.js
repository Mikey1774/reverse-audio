// Small wrapper over localStorage. Nothing here ever leaves the phone.
const KEYS = { used: 'ra.used', lastPlayers: 'ra.lastPlayers', game: 'ra.game' };

export function createStore(storage = globalThis.localStorage) {
  const read = (k) => {
    try {
      const raw = storage.getItem(k);
      return raw == null ? null : JSON.parse(raw);
    } catch {
      return null;
    }
  };
  const write = (k, v) => {
    try {
      if (v == null) storage.removeItem(k);
      else storage.setItem(k, JSON.stringify(v));
    } catch { /* storage full or blocked: the game still works this session */ }
  };

  return {
    getUsed() {
      const v = read(KEYS.used);
      return new Set(Array.isArray(v) ? v : []);
    },
    saveUsed(set) { write(KEYS.used, [...set]); },
    getLastPlayers() { return read(KEYS.lastPlayers); },
    saveLastPlayers(v) { write(KEYS.lastPlayers, v); },
    getGame() { return read(KEYS.game); },
    saveGame(state) { write(KEYS.game, state); },
  };
}
