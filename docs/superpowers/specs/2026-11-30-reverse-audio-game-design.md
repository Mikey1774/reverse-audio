# Reverse Audio Game: Design

*30 November 2026. Status: draft for approval. Revised after the "one player does it all" change.*

## 1. What it is and why

A family party game played on **one phone (or tablet)**. On their turn, a player records a secret word, hears their own recording **backwards**, and records their best copy of that backwards sound. A guesser wearing headphones/ear defenders then hears the copy **flipped back the right way round** and tries to guess the word. The fun is in how garbled, and how close, the double-reversed copy sounds.

Why: a bit of fun for the family. It must be **free** (to make, host and play), **dead simple** so a grandparent or a child understands every screen at a glance, and **look polished**, like a real app, not a web page.

### Goals
- Works on Android and iPhone phones, and on tablets (layout adapts).
- Costs nothing: no server, no accounts, no subscriptions, no app-store fees.
- Installs from a link and then behaves like an app: full screen, home-screen icon, splash screen, works offline.
- A crisp, gorgeous, playful interface with very plain wording.
- Updates (e.g. new word categories) reach phones automatically.

### Non-goals (for now)
- Multiple phones connected together / online multiplayer.
- App Store or Google Play listing (Play Store can be added later by wrapping the same app; see §4).
- Saving or sharing recordings.
- User accounts, cloud scores, leaderboards.

### Anti-goals (failure even if it "works")
- Any screen a non-techy person has to stop and puzzle over (e.g. the rejected "Play / Guess / Out" toggles).
- Recordings leaving the phone.
- Any running cost.

## 2. The game rules (as decided)

**A turn belongs to one player.** That player does everything:
1. Says the secret word (unlimited re-records).
2. Hears it backwards (unlimited replays).
3. Records a copy (one retry, no listening back).

The whole onus is on them: say the word clearly, or their own backwards clip is harder to copy.

**The guesser:**
- Wears headphones/ear defenders the whole time the player is recording, so they never hear the word or the copy being made.
- At the end, hears the copy reversed (up to **3 plays**) and says a guess out loud.
- If right, **the player scores 1 point**. The guesser never scores on that turn.

**Full-time guesser switch** (on the player setup screen):
- **On:** one named person guesses every turn, wears the headphones all game, and never scores.
- **Off:** the guesser rotates. Each turn the app names the player and a guesser from among the other players, and anyone else just watches that turn. Rotate fairly so everyone guesses roughly equally.
- Minimum players: 1 when the switch is on (plus the guesser), 2 when it is off. With 2 players they simply swap.

**Rounds:** the host sets **how many rounds**. **One round = every player has one turn.** E.g. 4 players × 3 rounds = 12 turns.

**Player's retries:**
- **Word recording:** record, play back and re-record as often as needed (fumbles, laughing, dropped phone), then **Lock it in**.
- **Copy recording:** they **cannot listen back**. After try 1 they choose **Lock it in** or **Try again**. Try again is allowed once, and the second recording is final.

**Words:**
- **"Pick words for us":** the host ticks one or more topics, and the app picks a random word each turn, shown only on the player's screen.
- **"We'll choose our own":** each turn the player types their word secretly ("Type your secret word. Only you can see this!") so the reveal still works.
- Words/phrases are **at most 3 words** (e.g. "Back to the Future"), with lengths kept similar within a category for fairness.

**End of game and ties:** after the last round, the winner screen. If players are tied for first, a **sudden-death shootout**, like penalties: each tied player takes a turn; if after an equal number of turns one has scored and another hasn't, they're out; repeat until one winner.

**Mistakes:**
- **Back on the player's screens:** the player can step back within their own turn (e.g. re-record the word before locking it in). Back never undoes the copy's lock-in and never lets them hear their copy.
- **Guesser's play count:** it never resets.
- **Score:** the score screen has **Change**, and scores can be edited from the scoreboard at any time.
- **Skip this turn:** a small menu option restarts a turn with a new word if something goes badly wrong.

**Players joining or leaving mid-game:** an **Edit players** button on every turn-start screen (and in the menu) opens the player list.
- Add a name or delete one, then tap Done, and the game carries on.
- A newcomer joins the turn order and starts on 0.
- Someone deleted keeps their score on the final board, shown as "left early".
- Deleting the person whose turn is about to start, or the current guesser, moves on to the next person.

## 3. Screens and flow

Mockups from the design conversation are in `.superpowers/brainstorm/251-1796038785/content/`. `player-setup-v2.html`, `round-flow-v4.html` and `setup2-end.html` show the agreed look and many of the screen elements. **The round flow there uses the older three-person turn**, so use it for components (big mic, greyed-until-recorded buttons, play counter, reveal), not for the sequence. The final visual polish happens in the build.

### Setup
1. **Players:** "Who's here?"
   - A **🎧 Full-time guesser** box with an on/off switch at the top.
     - On: choose the person; text "Nan wears the headphones every turn and doesn't score."
     - Off: "The guesser will take turns round the players."
   - Below it, the player list (add/remove names).
   - Next button.
2. **The game:**
   - Words:
     - **🎲 Pick words for us**, with a **Choose topics** button that opens a tick-box list.
     - **✍️ We'll choose our own**, with no extra explanation.
   - **How many rounds?** (− / + stepper).
   - **Start the game!**

### One turn
1. **Turn start:**
   - "Round 2 of 3 · Turn 3 of 4", the topic.
   - "🎙️ **Mike**, it's your turn" / "🎧 **Sarah**, headphones ON now!" / (if rotating) "Everyone else, sit back and watch."
   - "Pass the phone to *Mike*", then **I'm Mike, let's go**.
   - A small **Edit players** link.
2. **Say the word (Mike):**
   - Secret-word card (or the type-your-word step).
   - "Say it clearly!" and a **really big hold-to-record mic**.
   - After recording: **▶ Play back**, **↺ Re-record**, **🔒 Lock it in**.
3. **Copy it (Mike, one screen):**
   - **1 · Listen (as often as you like):** a **▶ Play** button that plays the reversed word.
   - **2 · Copy it:** a big hold-to-record mic.
   - At the bottom, **Lock it in** and **Try again**. They are greyed out until the first copy exists.
   - After try 1 the mic greys out, so Try again is the only way to re-record.
   - Warning text: "🙅 **No take-backsies!** Try again and whatever comes out next is what *Sarah* hears. Good luck."
4. **Guess (guesser):**
   - "🎧 *Sarah*, headphones off! What did *Mike* say?" and the topic.
   - **▶ Play (n of 3)** with a 3-segment counter.
   - Mike can hold the phone up and play it, or hand it to Sarah.
   - "Say your guess out loud, then…" and **Tap to reveal the answer**.
5. **Reveal and score:**
   - "The word was **ELEPHANT 🐘**". Built-in words carry an emoji; typed words don't.
   - "Did *Sarah* get it?" **✓ Yes** / **✗ Nope**.
   - Once tapped, show "✓ +1 to *Mike*" with **Change**, and the mini scoreboard.
   - **Next turn →** leads to the next turn start.

### End
- **"🏆 Mike wins!"** with a podium and the full scores.
- **Play again (same players)** and **New game** buttons.
- Sudden death first if tied.

### Menu (small, always reachable during a game)
- Scores (editable).
- Edit players.
- Skip this turn.
- End game.

## 4. Approaches considered

1. **Installable web app (PWA) hosted free on GitHub Pages.** *Chosen.* Free, works on Android and iPhone from one codebase, offline after first load, updates without app-store review. Downside: not discoverable in stores; people get it via a link or QR code.
2. **Native store app (Flutter / React Native).** Rejected: $25 for Google Play plus $99 a year for Apple, store review for every update, more work, and no gameplay benefit.
3. **PWA now, wrapped for Google Play later** (e.g. Capacitor, $25 one-off). Kept open as a future option, not part of this build.

## 5. How it works (architecture)

- **Everything runs on the device.** The "website" only hands out the app files (screens, code, word lists). There is no backend, and nothing is sent back. Any number of families can play at once because each phone runs its own copy.
- **Hosting:** GitHub Pages (free, HTTPS, which is required for microphone access). A free GitHub account is needed and the user will create it.
- **Installable app (PWA):**
  - A web app manifest with `display: standalone`, icons, theme colours and a splash screen.
  - A service worker caches everything for offline play.
  - On each online launch the app checks for a new version, downloads it in the background, and shows "New version ready, tap to update".
- **Audio:**
  - Capture **raw samples** from the mic (Web Audio). Do *not* use MediaRecorder, which produces different formats on iOS and Android.
  - Trim leading/trailing silence.
  - Reverse by flipping the sample array.
  - Play via an AudioBuffer.
  - The guesser hears `reverse(copyRecording)`.
  - This approach was **proven in a throwaway test page** (`spike/index.html`), which worked "spot on" on a PC in Chrome.
- **Recordings live only in memory** for the current turn and are discarded at the next turn. They are never stored or uploaded.
- **Hold-to-record:** press and hold records; releasing stops. Cap a recording at about 5 seconds.
- **Stored on the phone** (local storage):
  - The "used words" history, so words don't repeat across games until a category is exhausted. It survives app updates.
  - The last player list, for convenience.
  - An in-progress game. *(Builder's call:)* resuming mid-turn restarts that turn from its turn-start screen with a **new** word, because recordings are never saved. The abandoned word isn't counted as used.
- **Word lists:**
  - Shipped as data files in the app.
  - Around 150–200 entries per category, each with an optional emoji.
  - Adding a category means adding a file and publishing.
- **Categories:**
  - **Everyday:** Food & drink, Animals, Films & TV, Around the house, Famous people, Places & countries, Sports, Jobs, Music & bands.
  - **Fun:** Funny words, Silly sounds & body bits, Tongue twisters (hard mode), Superheroes & cartoon characters, Christmas, Party & holidays.
  - **Mix it up:** draws from all categories.
- **App feel:**
  - Full screen.
  - No pinch-zoom.
  - No text-selection or long-press callout (essential for hold-to-record on iOS).
  - Smooth transitions.
  - Haptic buzz on Android (iOS web apps can't vibrate).
  - Big touch targets.
  - Responsive layout, roomier on tablets, phone-first.

### Platform notes
- **iPhone:**
  - The ring/silent switch can mute web audio. Set `navigator.audioSession.type = "play-and-record"` where supported, and otherwise show a "turn your ringer on" tip.
  - iOS may re-ask for mic permission each launch.
  - Orientation lock isn't honoured on iOS.
- **Testing:** the user has Android only. **An iPhone must be borrowed for testing before release.**
- *(Builder's call:)* the spike used tap-to-start/stop and the deprecated ScriptProcessor, and was only tested on a PC. The **first build task** is to get it onto a phone over HTTPS (GitHub Pages) and check hold-to-record and audio on the real device. Where possible, move capture to AudioWorklet.
- The mockups say "How many goes each?" and show a three-person turn. This spec ("How many rounds?", one player per turn) wins wherever they differ.

## 6. Left to the builder
- Framework or none (keep it light; plain JS or a small framework built to static files).
- Exact visual design: polish within the established direction (dark navy base, bright pink, teal, amber and violet accents, rounded playful type such as Fredoka, chunky buttons). Fonts and icons must be bundled locally, never loaded from the internet at play time.
- The guesser rotation when the full-time guesser is off (fair, never the current player).
- Writing the word lists (≤3 words, family-friendly, similar length within a category).
- App name and icon design ("Reverse Audio", with the mirrored "Audio" logotype from the mockups, is the working name).
