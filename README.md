# StrategyGame

**Fault Lines** is a turn-based grand strategy game on a map of modern Europe, inspired by the genre of Hearts of Iron. It runs in the browser, saves on your device and works offline once installed.

## Play on a phone

1. In this repo: **Settings > Pages**, set the source to **Deploy from a branch**, choose `main` and `/ (root)`, then save.
2. Open `https://kaydenkamberi.github.io/StrategyGame/` in Safari.
3. Tap **Share > Add to Home Screen**. Open it once while online, and after that it works offline.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page layout and styling |
| `app.js` | Map drawing, touch controls, menus |
| `data.js` | Every number and table: countries, units, resources, focuses, draft laws |
| `engine.js` | Rules and AI: economy, supply, battles, battle plans, politics, spies |
| `events.js` | The events and their choices. Add your own here |
| `sound.js` | Sound effects, generated in the browser |
| `map.js` | The 102 regions (generated) |
| `sw.js`, `manifest.json` | Offline support and install |
| `tools/simulate.js` | Runs AI-only games to check balance: `node tools/simulate.js` |
| `tools/make_map.py` | Rebuilds `map.js` from the `world-atlas` npm package |

Country outlines: Natural Earth (public domain). The scenario is fictional and army sizes are rough estimates tuned for play.
