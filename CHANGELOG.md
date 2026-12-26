# Changelog

All notable changes to Ledger are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-26

### Added

- Edit entries: tap an entry to change its details or its date, move it up or down, or delete it. Changes save as you make them, and a tap anywhere else closes the editor.
- Select several entries: press and hold one, tap the others (or Select all), then delete them or move them to another date at once.
- Undo after deleting entries or moving them to another date.
- Import from a CSV file, such as a Ledger export from another phone or from the earlier `com.theledger.app` build. Entries already in your ledger are skipped, rows that can't be read are listed by row number, and the import can be undone.

### Changed

- The title on the home screen now reads "Ledger", matching the app's name.
- The detail box wraps long text and grows as you type, so the whole entry stays in view. Shift+Enter adds a line break.
- The export keeps the order you give entries within a day, so importing the file restores it.
- The Vault in Bit My Tongue lists lines by the date they're filed under, newest first, in the order you set.

### Fixed

- The Android back button goes back instead of closing the app: it closes an open editor, calendar or selection, then returns from an account to the home screen.

## [0.0.1] - 2026-10-13

### Added

- Three rooms, each with its own stats: **The Receipts** (a Top Offenders leaderboard and a Villain of the Month), **Bit My Tongue** (the Vault of lines you never said) and **Taking the L** (a weekly chart that only crashes).
- Tap-first logging: one tap logs an entry and plays a voice line, and the details are optional.
- A calendar to log to any date.
- Light and dark themes. The app follows the device's setting until you pick one with the toggle, and then remembers your choice.
- Export of every entry to a CSV file that opens correctly in Excel. On Android it opens the share sheet.
- Works fully offline, with no account, ads or tracking. Requires Android 6.0 or newer.

[Unreleased]: https://github.com/abhishekng54/ledger/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/abhishekng54/ledger/compare/v0.0.1...v0.1.0
[0.0.1]: https://github.com/abhishekng54/ledger/releases/tag/v0.0.1
