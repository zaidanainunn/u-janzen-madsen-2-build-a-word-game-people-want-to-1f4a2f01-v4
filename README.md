# INK & EMBER: STORM

[![Competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zaidanainunn/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-v4/rank.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zaidanainunn/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-v4/reward.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word duel: type words, cast spells, outwit five rivals, ride the storm. **v4 is a readability revision of v3 "STORM"** — mechanics and content are identical; every screen was made more readable (bigger HOW TO PLAY type, brighter subtitle, NEXT as a badge inside the rival card, breathing room on the storm banner, HP values on dark chips above their bars, larger and brighter footer and event log).

## How to play

- **Type letters** to build a word — **ENTER** casts it. **SPACE** redraws the rack (the rival strikes). **BACKSPACE** clears.
- The **FIRST letter sets the element**: vowels are WATER (heal), J Q X Z K are EMBER (burn), the rest are STONE (hit).
- **Same element twice in a row**: SURGE x2, x3… A word starting with the last letter of the last word: **LINK +2**.
- Read the rival's **NEXT move** — hit, heal, shield or burn — and play around it. Each rival has a 3-step cycle.
- Win a duel to **draft a relic** (18 relics in 6 sets; own 2 of a set for a set bonus). Beat all five rivals: PIP (30 HP), MIRA (38), VOSS (46), ASH (54), NYX (62).
- One **STORM event per duel** (EMBER STORM, DROUGHT, WILD TIDE, FROST, INK FLOOD) twists the rules.
- 3,327-word lexicon. Score: 60×duels won + damage + 8×words + 15×links + 12×surge casts + 3×HP left + 10×relics + 20×mastery levels. Grades S≥950, A≥800, B≥600.

## Run

Open `game/index.html` in a browser, or serve the folder: `python3 -m http.server 4173` and visit `http://localhost:4173/game/`. Screenshots: `game/index.html?shot=title|play|draft|end`.
