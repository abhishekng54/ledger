/**
 * All user-facing UI copy (chrome, labels, hints, empty states).
 *
 * This intentionally EXCLUDES the comedic "voice" lines that print after a
 * log — those live in voiceLines.ts because they're iterated on far more
 * often and may be authored by someone else. Keep that separation.
 */

export const STRINGS = {
  app: {
    wordmark: "LEDGER",
    subline: "Your emotional bookkeeping. Three accounts open.",
    kicker: "NO LOGIN \u00B7 OFFLINE \u00B7 ON THIS DEVICE",
    footer:
      "Works offline. Nothing leaves this device \u2014 no account, no internet, no machine reading it.",
  },

  nav: {
    back: "\u2039 All accounts",
    tabLog: "Log",
    tabStats: "The damage",
  },

  theme: {
    toLight: "\u2600 Light",
    toDark: "\u263E Dark",
    ariaToggle: "Toggle light or dark theme",
  },

  log: {
    hintToday: "Tap to log. Details optional.",
    /** Receives the pretty date string. */
    hintOtherDay: (date: string) => `Logging to ${date}.`,
    cardCountSuffix: " on the books",
    detailFallback: "logged, no comment",
    entryOne: "entry",
    entryMany: "entries",
    emptyToday: "Nothing on the books for this day. Yet.",
    emptyPast: "Nothing on the books for this day.",
    hintEdit: "Tap an entry to edit it. Press and hold to select several.",
  },

  edit: {
    ariaDate: "Change the date",
    moveUp: "Move up",
    moveDown: "Move down",
    delete: "Delete",
    /** Shown once a change has saved itself. */
    saved: "\u2713 Saved",
    undo: "Undo",
    deleted: (n: number) => (n === 1 ? "Entry deleted." : `${n} entries deleted.`),
    /** Receives the entry count and the pretty date string. */
    movedTo: (n: number, date: string) =>
      n === 1 ? `Moved to ${date}.` : `Moved ${n} entries to ${date}.`,
  },

  select: {
    count: (n: number) => `${n} selected`,
    all: "Select all",
    changeDate: "\u25A6 Change date",
    delete: "Delete",
    ariaClear: "Clear selection",
    ariaBar: "Selected entries",
  },

  calendar: {
    labelToday: "TODAY \u00B7 tap to pick another day",
    labelOtherDay: "VIEWING ANOTHER DAY",
    jumpToday: "Jump to today",
    ariaPrevMonth: "Previous month",
    ariaNextMonth: "Next month",
  },

  export: {
    button: "\u2B07 Export to CSV / Excel",
    /** Receives the total entry count. */
    meta: (count: number) => `${count} total entries \u00B7 stays on device`,
  },

  import: {
    button: "\u2B06 Import from CSV",
    busy: "Reading the file\u2026",
    meta: "A CSV exported from Ledger, or one with the same columns",
    empty: "Nothing imported. That file is empty.",
    unreadable: "Nothing imported. That file couldn't be read.",
    noHeader:
      "Nothing imported. The first row must name the columns, with at least account and date (who, what and logged_at are optional), as in a Ledger export.",
    noEntries: "Nothing imported. There are no entries in that file.",
    imported: (n: number) => `Imported ${n} ${n === 1 ? "entry" : "entries"}.`,
    nothingImported: "Nothing imported.",
    duplicates: (n: number) => `${n} ${n === 1 ? "was" : "were"} already in your ledger.`,
    /** Receives the problem count and the formatted list of the first few. */
    problems: (n: number, list: string) => `${n} ${n === 1 ? "row" : "rows"} couldn't be read: ${list}.`,
    problem: (row: number, reason: string) => `row ${row} (${reason})`,
    more: (n: number) => `and ${n} more`,
    undo: "Undo import",
    undone: (n: number) => `Import undone: removed ${n} ${n === 1 ? "entry" : "entries"}.`,
    ariaDismiss: "Dismiss",
    reasons: {
      noAccount: "no account",
      unknownAccount: (name: string) => `unknown account \u201C${name}\u201D`,
      noDate: "no date",
      badDate: (date: string) => `can't read the date \u201C${date}\u201D`,
    },
  },
} as const;
