# Reverse Audio 🎙️

A free family party game for one phone. On your turn you:

1. Say a secret word.
2. Hear it played backwards.
3. Copy the backwards sound as best you can.

The guesser, who has headphones on while you record, then hears your copy flipped back the right way round and tries to guess the word. If they get it, you score.

- Works on Android and iPhone, phones and tablets.
- No accounts, no adverts, no cost.
- Works offline once installed.
- Recordings never leave the phone and are deleted after each turn.

**Play it:** _link goes here once it's published on GitHub Pages_

## Install it on a phone

**Android (Chrome)**
1. Open the link.
2. Tap **Install app** when it pops up, or use ⋮ → **Add to Home screen**.
3. Open it from the new icon. It runs full screen and works offline.

**iPhone / iPad (Safari)**
1. Open the link in Safari.
2. Tap the **Share** button, then **Add to Home Screen**.
3. Open it from the new icon.
4. Turn your ringer on (silent switch off) so you can hear the game.

The first time you record, tap **Allow** when it asks to use the microphone.

## Adding or changing words

Word lists live in `words/`, one file per topic, listed in `words/index.json`.

Each entry is at most 3 words, with an optional emoji:

```json
{ "text": "Fish and chips", "emoji": "🐟" }
```

After editing:

```
npm test            # checks every list (150–200 words, no duplicates, ≤3 words)
npm run precache    # adds any new files to the offline cache list
```

Then bump the version **in both** `js/version.js` and `sw.js` (for example `1.0.0` → `1.0.1`) and push. Everyone's app shows **"New version ready, tap to update"** the next time it opens online.

## Developing

```
npm install
npm test
npm run serve       # http://localhost:8123
```

- `http://localhost:8123/?tone` uses a test tone instead of the microphone.
- `?sw` turns on the offline cache locally (it's off on localhost so edits show straight away).
- `dev/audio-check.html` is a bare recorder test page.

Design: [docs/superpowers/specs/2026-11-30-reverse-audio-game-design.md](docs/superpowers/specs/2026-11-30-reverse-audio-game-design.md)
