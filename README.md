<div align="center">

# Ledger

**A private emotional ledger for the things that stay with you.**

Log who wronged you, what you held back and what went wrong, then see the patterns. It works offline, keeps everything on your phone, and has a sense of humour about all of it.

[![Latest release](https://img.shields.io/github/v/release/abhishekng54/ledger?label=release)](https://github.com/abhishekng54/ledger/releases/latest)
[![License](https://img.shields.io/github/license/abhishekng54/ledger)](LICENSE)
![Android 6.0+](https://img.shields.io/badge/Android-6.0%2B-3DDC84?logo=android&logoColor=white)

**[Download the latest version](https://github.com/abhishekng54/ledger/releases/latest)** · [What's new](CHANGELOG.md) · [Build from source](#build-from-source)

</div>

## What is Ledger?

Ledger is a quick, private way to keep track of the feelings that usually go unrecorded. Instead of a mood score or a diary entry, you keep three accounts, each pointing in a different emotional direction, and tap to log an entry the moment something happens. The stats are the point: over time you see who keeps landing on your list, what you keep holding back, and how your setbacks add up.

It does this with a deadpan sense of humour. Every log is answered with a short line in that account's voice, which takes the pressure off tracking.

## The three accounts

| Account | Points at | You log | You get |
| --- | --- | --- | --- |
| **The Receipts** | Others | Who wronged you, and what they did | A Top Offenders leaderboard and a Villain of the Month |
| **Bit My Tongue** | Restraint | The times you held back, and the line you didn't say | The Vault of lines you never said |
| **Taking the L** | Yourself | Your losses | A weekly chart that only crashes |

## Features

- **Tap first, type optional.** One tap logs an entry and plays a voice line; the details are optional and never block logging.
- **Any date.** Log to today or pick a day from the calendar.
- **Change anything.** Tap an entry to edit it; changes save as you type. Move it up or down in the day's list, change its date or delete it. Press and hold to select several entries and delete them or change their date at once. Deleting and changing dates can be undone.
- **Light and dark themes.** The app follows your phone's setting until you pick one with the toggle, and then remembers your choice.
- **Export and import.** Save or share every entry as a CSV file that opens correctly in Excel (on Android it opens the share sheet), and import a CSV to restore a backup or move to a new phone. Importing the same file twice doesn't duplicate entries.
- **Private by design.** No account, no ads, no tracking, and it works fully offline.

## Download and install

**[Download the latest version](https://github.com/abhishekng54/ledger/releases/latest)**

1. On your Android phone, open the link above. Under **Assets**, tap `ledger-<version>.apk`. Your phone downloads the file.
2. Open the downloaded file and tap **Install**. If Android asks, allow installs from your browser ("Install unknown apps"). This is normal for apps that don't come from an app store.
3. Open **Ledger**.

It needs Android 6.0 or newer. What changed in each version is listed on the [releases page](https://github.com/abhishekng54/ledger/releases) and in the [changelog](CHANGELOG.md).

If you previously installed a build signed with a different key, uninstall it first. Developers can also install with `adb install -r ledger-<version>.apk`.

The application ID is `io.github.abhishekng54.ledger`. An earlier build with the ID `com.theledger.app` is a separate app and is not upgraded: export a CSV from it, import that file into Ledger (**Import from CSV** on the home screen), then uninstall the old app.

## Privacy

No network calls, no analytics, no accounts. Entries are stored in the app's local storage on your device, so they are removed if you uninstall the app or clear its data. Use the CSV export to keep a copy, and **Import from CSV** to restore it.

---

*The rest of this page is for people who want to build the app or contribute.*

## Build from source

Built with React 18, TypeScript 5, Vite 5 and Capacitor 7 (Android), with the Filesystem and Share plugins. There is no backend and the app makes no network calls.

### Prerequisites

| Tool | Version | Needed for |
| --- | --- | --- |
| Node.js | 20 or newer | Everything (the Capacitor CLI requires 20+) |
| npm | 10 or newer | Everything |
| JDK | 21 | Android build |
| Android SDK | Platform 35 (min SDK 23 / Android 6.0) | Android build |

The easiest way to get the Android SDK is [Android Studio](https://developer.android.com/studio). Gradle (8.11.1) and the Android Gradle Plugin (8.7.2) are fetched automatically by the project's Gradle wrapper.

The steps below were verified from a clean clone on macOS with Node 20.18, npm 10.8 and JDK 21.

### Run in the browser

All commands run from the repository root.

```bash
git clone https://github.com/abhishekng54/ledger.git
cd ledger
npm ci            # install exact dependency versions from package-lock.json
npm run dev       # dev server at http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-check, then production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check only |
| `npm run cap:sync` | Build, then copy `dist/` and the plugins into the Android project |
| `npm run cap:open` | Open the Android project in Android Studio |

### Build the Android APK

The native project is committed in `android/`. Point the build at your JDK and Android SDK, then build:

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 21)   # macOS; on other systems point JAVA_HOME at a JDK 21
export ANDROID_HOME=$HOME/Library/Android/sdk      # adjust to where your Android SDK is installed

npm ci
npm run cap:sync              # build the web app and copy it into android/
cd android
./gradlew assembleDebug       # Windows: gradlew.bat assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

Run `npm run cap:sync` again whenever the web code changes, so the new build is copied in before you assemble the APK. Android Studio sets the SDK location for you: run `npm run cap:open`, then press Run.

### Release build

To publish a signed build, follow the standard Android procedure:

1. Create a keystore with `keytool -genkey -v -keystore ledger-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias ledger`.
2. Add a signing configuration to `android/app/build.gradle`, reading the passwords from a local, untracked file.
3. Run `./gradlew bundleRelease` for a Play Store bundle (`.aab`), or `./gradlew assembleRelease` for an APK.
4. An APK from `assembleRelease` is unsigned. Align and sign it before it will install:
   ```bash
   BT=$ANDROID_HOME/build-tools/34.0.0
   $BT/zipalign -p -f 4 app/build/outputs/apk/release/app-release-unsigned.apk ledger-<version>.apk
   $BT/apksigner sign --ks ledger-release.jks --ks-key-alias ledger ledger-<version>.apk
   $BT/apksigner verify ledger-<version>.apk
   ```

Never commit the keystore or its passwords.

## Releasing

Versions follow [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`), and release notes follow [Keep a Changelog](https://keepachangelog.com/).

For each release:

1. In `CHANGELOG.md`, move the entries under **Unreleased** to a new `## [x.y.z] - YYYY-MM-DD` heading, grouped as Added, Changed, Fixed or Removed, and update the links at the bottom of the file.
2. Raise `versionCode` by one and set the new `versionName` in `android/app/build.gradle`, with the same version in `package.json`.
3. Add `fastlane/metadata/android/en-US/changelogs/<versionCode>.txt` (500 characters at most).
4. Merge those changes into `main` through a pull request.
5. Build and sign the release APK (see [Release build](#release-build)) and name it `ledger-<versionName>.apk`.
6. Tag the merge commit on `main` as `v<versionName>` (for example `v0.0.1`), then create a GitHub release from that tag: the title `Ledger <versionName>`, the notes copied from the changelog section (or **Generate release notes**), and the APK attached. APKs are not committed to the repository.

Label pull requests `enhancement`, `bug` or `documentation`, so the generated release notes group them under New features, Bug fixes and Documentation.

The store listing text lives in `fastlane/metadata/android/en-US/` and is the format F-Droid reads from the source repository.

## Configuration

The application ID is `io.github.abhishekng54.ledger`, a reverse-domain ID under the project owner's GitHub namespace. It is set in these places, which must stay in sync:

- `capacitor.config.ts`: `appId` and `appName`.
- `src/constants/config.ts`: the `APP` constant.
- `android/app/build.gradle`: `namespace` and `applicationId`.
- `android/app/src/main/res/values/strings.xml`: `package_name`.
- The package of `MainActivity.java` and its folder under `android/app/src/main/java/`.

Changing the ID after release makes it a different app: existing installs are not upgraded.

## Project structure

The code is deliberately modular, so rooms and copy can change without ripple effects.

```
android/              Native Android project (Capacitor)
fastlane/             Store listing text and changelogs
src/
├── types/            Domain types, the shared contract (Entry, RoomConfig, ...)
├── constants/
│   ├── config.ts     Storage keys, app identity, CSV and haptic settings
│   ├── strings.ts    All user-facing UI copy
│   ├── voiceLines.ts The comedic voice per room
│   └── theme.ts      Dark and light palettes
├── lib/              Framework-free logic (pure, testable)
│   ├── date.ts       ISO date helpers (timezone-safe)
│   ├── storage.ts    Offline storage (localStorage with an in-memory fallback)
│   ├── entries.ts    Data model: persistence, CRUD, selectors
│   ├── voice.ts      Voice-line selection
│   ├── csv.ts        CSV build, plus the browser and native export paths
│   ├── csvImport.ts  CSV import: parsing, validation, skipping duplicates
│   └── backStack.ts  Back button: one history entry per open screen or panel
├── hooks/
│   ├── useEntries.ts Entries state, persistence and actions
│   ├── useTheme.ts   Theme state: follows the device until the user toggles
│   └── useBackLayer.ts Lets back close a screen or panel
├── rooms/            One file per room: config and its own Stats renderer
│   ├── index.ts      Room registry, the one place to add a room
│   ├── receipts.tsx
│   ├── tongue.tsx
│   └── L.tsx
├── components/       Presentational React (Home, Room, LogTab, EntryRow, EntryEditor, SelectionBar, ImportBar, ...)
│   └── ui/           Shared primitives (AutoTextarea, Toast, ...)
├── styles/styles.ts  Style tokens and themed global CSS
└── Ledger.tsx        Root: wires hooks and routing
```

### Adding a room

1. Add its key to `RoomKey` in `src/types/index.ts`.
2. Add its voice to `src/constants/voiceLines.ts`.
3. Create `src/rooms/<name>.tsx` exporting a `RoomModule` (config and `Stats`).
4. Register it in `src/rooms/index.ts` (`ROOMS` and `ROOM_ORDER`).

Nothing else changes: Home, Room and the stats views all read the registry.

## Contributing

`main` is protected: direct pushes, force-pushes and deleting the branch are blocked, and every change goes through a pull request.

1. Branch from `main`.
2. Make your change, then check it: `npm run typecheck && npm run build`.
3. Open a pull request into `main` with a short description of what changed and why.
4. Resolve all review conversations before merging.

Do not commit `node_modules/`, `dist/`, build output, keystores or local environment files; the included `.gitignore` files already exclude them.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `SDK location not found` | Set `ANDROID_HOME` to your Android SDK, or put `sdk.dir=/path/to/Android/sdk` in `android/local.properties`. Android Studio creates that file for you. |
| `Could not read script ... cordova.variables.gradle as it does not exist` | The generated plugin folder is missing. Run `npm run cap:sync` before building. |
| `invalid source release: 21` or `Unsupported class file major version` | Gradle is using the wrong JDK. Point `JAVA_HOME` at a JDK 21. |
| `Could not find the web assets directory: ./dist` | Run `npm run build` first (`npm run cap:sync` does this for you). |
| The phone refuses to install the APK | Allow installs from unknown sources for the app you opened it with, and uninstall any earlier build signed with a different key. |
| Changes don't show up in the app | Run `npm run cap:sync` before building the APK, so the new web build is copied in. |

## License

Apache License 2.0. See [LICENSE](LICENSE).
