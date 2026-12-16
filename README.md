<img align="right" src="public/puff.svg" width="114" alt="">

# Fartscope

**English** · [Русский](README.ru-RU.md) · [Español](README.es-ES.md) · [Bahasa Indonesia](README.id-ID.md) · [简体中文](README.zh-CN.md)

**One fart. Four courses.** Record a few seconds and find out what you ate today. Pea soup with music inside? A little caviar from a hungry scorpion? The cat would like to go on record that it wasn’t him.

**[Try Fartscope →](https://msartaev.github.io/pukoskop/en.html)**

## Give it a spin

1. Tap **Play demo with sound** to try it without a microphone. Turn up the volume at your own risk.
2. For your own report, tap **Record a fart**. You have seven seconds. Tap **Done** to finish early, or choose an audio file up to one minute long and 10 MB in size.
3. See the duration, peak level and burst count next to your menu. Switch languages at any time on the results screen. The scene, dishes and portions stay the same.

**Share** sends a 1080 × 1350 PNG with “Try Fartscope!” and a link to the same language. If a chat app drops the caption, use **Copy invite with link**. You can also save the card when file sharing is unavailable.

## What stays on your device

Your browser processes the audio in memory. Recording stops when you leave the tab. Fartscope never uploads the recording or saves your reports. It remembers your language choice and recent scene numbers when browser storage is available. The [home page](https://msartaev.github.io/pukoskop/) uses your saved choice, then your browser languages, then English. A shared link opens its own language without changing that preference.

The public total includes completed microphone and file reports. Demos are excluded. Only the GitHub Pages app sends event types to the counter. It stores daily totals in Moscow time for visits, completed reports (including demos), demo starts and Share taps. The browser remembers the last opening time to group openings less than 30 minutes apart into one visit.

The app is free and requires no account. The optional Boosty link stays hidden unless you set a public profile in [src/config.ts](src/config.ts) and rebuild.

## Under the hood

- The audio analyzer measures peak level in dBFS and calculates RMS in 20 ms windows. A pause of at least 120 ms separates bursts.
- Seven sound categories have eight scenes each. Each category plays through a shuffled set and avoids the last four scenes when a new round starts. The demo cycles through seven synthesized sounds with changes in pitch and texture.
- The pantry holds 32 groups of eight foods and eight preparations, giving 2,048 combinations. The same audio produces the same menu and weights. The first two demos have special menus. Four portions together weigh at most 5 kg.

## Run locally

Use Node.js 20 or later, npm and a local web server. From the repository root, run these commands with Python 3 installed.

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Open the [local app](http://127.0.0.1:8080/dist/en.html) or the [browser audio test](http://127.0.0.1:8080/tests/audio.html). The test uses a synthetic stream and a WAV file without requesting microphone access. Live recording requires HTTPS or localhost.

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check strict TypeScript types without emitting files |
| `npm run build` | Compile the app and build the five language pages in `dist/` |
| `npm test` | Build and run the Node.js tests |
| `npm run deploy` | Run the tests and publish the build to `gh-pages` |

The source lives on `main`. GitHub Pages serves the root of `gh-pages`. To deploy, commit your changes first. The script checks the remote and working tree, clones the deployment branch into a temporary directory, and pushes without rewriting history. You need write access to the repository.

## Project guide

- [audio.ts](src/audio.ts) and [capture.ts](src/capture.ts) handle input. [sound.ts](src/sound.ts) measures audio, generates demo sounds and selects portions.
- [events.ts](src/events.ts) and [pantry.ts](src/pantry.ts) define scenes and recipes. Keep the entries in [en.ts](src/en.ts), [es.ts](src/es.ts), [id.ts](src/id.ts) and [zh.ts](src/zh.ts) in the same order as the originals.
- [copy.ts](src/copy.ts), [language.ts](src/language.ts) and [reports.ts](src/reports.ts) handle translations and language selection.
- [app.ts](src/app.ts), [display.ts](src/display.ts), [card.ts](src/card.ts) and [share.ts](src/share.ts) handle the interface, waveform, PNG and invitation. The app has no runtime dependencies.

## Credits

Some food names and energy values come from the U.S. Department of Agriculture, Agricultural Research Service, [FoodData Central, SR Legacy, April 2018](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip), CC0 1.0, accessed December 16, 2026. Where available, the third field in each food entry is its FDC ID. Energy uses nutrient ID 1008. The catalog is bundled with the app.

Manrope is bundled under the [SIL Open Font License 1.1](public/OFL.txt).
