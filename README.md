<div align="center">

<img src="docs/images/hero.png" alt="Posy: a shelf with a lemon tree, a bouquet, a cactus, a bonsai, toadstools, a monstera and succulents, all fully grown" width="100%">

<br>

**Posy turns your New Year goals into plants.**<br>
Every goal starts as a seed and grows as you make progress. Related goals grow together.

For Mac (Apple silicon) and Android

</div>

## See it bloom

[![A short film showing a goal growing from a seed to a flower](docs/images/posy.gif)](docs/posy.mp4)

<div align="center"><sub><a href="docs/posy.mp4">Watch it in full quality</a></sub></div>

## What it looks like

<img src="docs/images/mac.png" alt="Posy on a Mac, with today's to-do list on the left and goals standing on grouped shelves on the right">

<img src="docs/images/phones.png" alt="Five phone screens: today's to-do list, a reading list with star ratings and covers, a 30-day challenge with its past attempts, a year without soda at 45 percent, and the shelf in dark mode">

## Eight plants, ten phases each

Pick what each goal grows into. The plant always shows how far you are, from a seed to something worth a visit from a butterfly.

<img src="docs/images/plants.png" alt="A chart of eight plants, each in ten phases of growth: flowers, bonsai, berry bush, succulents, cactus, monstera, fruit tree and toadstools">

## A garden for what you finish

Move fully grown plants out to the garden, where they stay year after year. The garden fills with life as you go: a robin comes for the first plant, and a new animal arrives at every fifth.

<img src="docs/images/garden.png" alt="A garden with a pink cottage, a pond and twenty-one finished plants, visited by a robin, a rabbit, a hedgehog, ducks and a fox">

## A goal for every kind of goal

Most trackers only count. Posy knows that reading a book, dropping a habit and running a faster 5k are different things.

| If your goal is… | Posy tracks it as | For example |
| --- | --- | --- |
| Collecting things | A list, where each entry keeps its own details | Read 24 books |
| A regular habit | A daily, weekly or monthly rhythm on a calendar | Cycle twice a week |
| Giving something up | Percent complete, by date, minus the days you missed | No soda for a year |
| An unbroken run | A challenge you start and give up yourself, with every attempt kept | 30 days of sketching, 75 Hard |
| Adding up | A running total | Ride 1,500 km, save 2,000 |
| A faster time or a heavier lift | Your best result so far | 5k in under 25 minutes |
| One big thing | Steps to tick off | Learn the piano |

## Highlights

- **Lists with real detail.** Give a book an author, a star rating, a review and a cover. Ten kinds of detail are built in: text, notes, stars, numbers, dates, choices, yes or no, links, checklists and photos.
- **Goals that grow together.** Club related goals, and each one becomes part of the same plant: a flower in the bouquet, a cane on the berry bush, an arm of the cactus.
- **A clear to-do list.** What's open today, this week and this month, in one place.
- **Shelves in groups.** Goals sort themselves into Fitness, Learning, Food and more. Move them around or name your own groups.
- **One tap, if you want it.** Choose which goals finish with a single tap. The rest ask first, so nothing gets ticked off by accident.
- **Challenges with a start and an end.** Press Start, log your days, and if it doesn't work out, press Give up. Posy keeps the attempt and your reason, and you begin again from zero.
- **Room for real life.** A missed day costs one day, not the whole goal. Add a reason if you want to remember why.
- **Plain words in, goals out.** Paste a list such as the one below, and Posy sets up each goal.
- **A room, not a list.** Shelves stand in a sunlit room whose windows follow the time of day, with a cat asleep in an empty spot.
- **Alive, gently.** Plants sway in a light breeze, a watering can pours when you log something, and bees, ladybirds and butterflies drop by as plants flower. You can switch it off.
- **Light and dark**, following your device.

```
Read 24 books

Keep moving:
Cycle twice a week
Sub-25-minute 5k

Learn the piano
> Learn to read sheet music
> First full song
```

A heading ending in a colon starts a group that grows together, a blank line ends it, and `>` adds a step to the goal above.

## Private by design

There is no account, no server and no tracking. Goals are saved on your own devices.

If you use both a Mac and a phone, they sync directly over your home Wi-Fi while Posy is open on both. Everything they exchange is encrypted with a pairing code that only your devices know. Changes made on both sides are merged, so progress added on your phone and on your Mac adds up.

## Build it yourself

You need Node 22 or later. Android builds also need JDK 21 and the Android SDK.

```bash
git clone https://github.com/MiteshYV/Posy.git
```

```bash
cd Posy && npm install
```

| Command | What it does |
| --- | --- |
| `npm run mac:dev` | Runs the Mac app |
| `npm run mac` | Builds the Mac app into `release/` (run this on a Mac) |
| `npm run android` | Builds the Android app into `android/app/build/outputs/apk/release/` |
| `npm run dev` | Opens the interface in a browser, for quick changes |
| `npm test` | Tests the goal logic, merging and encryption |

To install your own Android build, sign it: create a key in `android/` and describe it in `android/keystore.properties` with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`. Keep both private, and use the same key every time so that updates keep your goals.

<details>
<summary><b>How the code is organised</b></summary>

<br>

One React interface is wrapped with [Electron](https://www.electronjs.org) for the Mac and [Capacitor](https://capacitorjs.com) for Android.

| File | What's in it |
| --- | --- |
| `src/model.js` | Goals, entries, merging, dates and progress |
| `src/kinds.js` | The ready-made goal types, and reading goals from plain words |
| `src/Vase.jsx`, `src/Plants.jsx` | The plants and pots, all drawn in code |
| `src/Garden.jsx`, `src/Animals.jsx`, `src/garden.js` | The garden, its animals, and when each one arrives |
| `src/Room.jsx` | The walls, windows, shelves and props |
| `src/Motion.jsx`, `src/motion.css` | The breeze, the visitors and other movement |
| `src/growth.js` | The ten phases of each plant. Open `/video/plants.html` in `npm run dev` to see them all |
| `src/store.js`, `src/seal.js` | Saving, syncing and encryption |
| `src/App.jsx`, `Dock.jsx`, `List.jsx`, `Entry.jsx`, `Form.jsx`, `Paste.jsx` | The screens and navigation |
| `electron/main.js` | The Mac window, saved files and the sync server |
| `video/` | The film above, built from the app's own drawings |

Goals on the Mac are in `~/Library/Application Support/Posy/`.

To retake the pictures or render the film again, run `npx vite --port 4185`, then `node scripts/screenshots.cjs` or `node scripts/film.cjs`. These need Playwright, and the film also needs ffmpeg.

</details>
