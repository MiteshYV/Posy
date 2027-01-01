# Posy

New Year goals as flowers. A single goal is one stem; a bunch of related items is a bouquet. Flowers open as you make progress.
One React UI, wrapped with Electron for the Mac and Capacitor for Android.

| Command | What it does |
| --- | --- |
| `npm install` | Set up (Node 22 or later) |
| `npm run mac:dev` | Run the Mac app |
| `npm run mac` | Build the Apple silicon Mac zip into `release/` (run on a Mac) |
| `npm run android` | Build the APK (needs JDK 21 and the Android SDK) |
| `npm test` | Model, merge and encryption tests |
| `node scripts/icons.cjs` | Redraw the app icons (needs Playwright) |

- `src/kinds.js`: the ready-made lists (books, places, runs…) and detail types. Add a new template here.
- `src/Paste.jsx`: adding a whole list at once; `readList` and `guess` in `src/kinds.js` turn plain words into goals.
- `src/Form.jsx`, `src/List.jsx`, `src/Entry.jsx`: setting up a goal, the list inside it, and one entry.
- `src/model.js`: data, merging and dates. `src/seal.js`: sync encryption. `src/store.js`: saving and the phone side of sync.
- `electron/main.js`: Mac window, saved file (`~/Library/Application Support/Posy/goals.json`, photos beside it in `photos/`) and the sync server on port 47127.
- `src/Vase.jsx`: the flower and vase drawings.

Keep `android/posy.jks` and `android/keystore.properties` private and backed up. Android only installs an update over the
old app, keeping its goals, if it is signed with the same key. Raise `versionCode` in `android/app/build.gradle` for each update.
