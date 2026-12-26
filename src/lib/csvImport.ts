/**
 * CSV import: reads a CSV with the export's columns back into entries.
 *
 * The first row must name the columns, with at least `account` and `date`;
 * `who`, `what` and `logged_at` are optional and the order doesn't matter. That
 * covers the app's own export (a backup, or moving to a new phone) and a sheet
 * filled in by hand or re-saved by Excel, which may change the delimiter, the
 * date format and the encoding.
 *
 * Everything here is pure except `readTextFile`.
 */
import type { Entry, ISODate, RoomKey } from "../types";
import { CSV } from "../constants/config";
import { STRINGS } from "../constants/strings";
import { ROOM_LIST } from "../rooms";
import { toISO } from "./date";
import { newId } from "./entries";

export interface ImportProblem {
  /** Spreadsheet row number: the header is row 1. */
  row: number;
  reason: string;
}

export interface ImportResult {
  /** New entries, ready to add. */
  entries: Entry[];
  /** Rows skipped because the same entry is already in the ledger. */
  duplicates: number;
  /** Rows that couldn't be read. */
  problems: ImportProblem[];
  /** Set when the file as a whole can't be imported. */
  error?: string;
}

/** Read a picked file as text: UTF-8, or Windows-1252 for a file Excel saved on Windows. */
export function readTextFile(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const bytes = new Uint8Array(reader.result as ArrayBuffer);
      try {
        resolve(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      } catch {
        resolve(new TextDecoder("windows-1252").decode(bytes));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

/** Split CSV text into rows of cells: quoted cells, doubled quotes, any line ending. */
export function parseCsv(text: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && cell === "") {
      quoted = true;
    } else if (c === delimiter) {
      row.push(cell);
      cell = "";
    } else if (c === "\r" || c === "\n") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += c;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** The delimiter the header row uses most: comma, or semicolon or tab from a spreadsheet. */
function detectDelimiter(text: string): string {
  const end = text.search(/[\r\n]/);
  const header = end === -1 ? text : text.slice(0, end);
  let best = ",";
  let bestCount = 0;
  for (const d of [",", ";", "\t"]) {
    const count = header.split(d).length - 1;
    if (count > bestCount) {
      best = d;
      bestCount = count;
    }
  }
  return best;
}

const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Account names as written in a CSV: the room's name (with or without "The"), key or glyph. */
function roomLookup(): Map<string, RoomKey> {
  const map = new Map<string, RoomKey>();
  for (const { config } of ROOM_LIST) {
    for (const name of [config.name, config.name.replace(/^the\s+/i, ""), config.key, config.glyph]) {
      map.set(normalize(name), config.key);
    }
  }
  return map;
}

const ISO_DATE = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/;
const NUMERIC_DATE = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/;

/**
 * Whether the file writes numeric dates day first (31/12/2026) or month first
 * (12/31/2026). A number above 12 settles it; otherwise follow the device's locale.
 */
function detectDayFirst(cells: string[]): boolean {
  let dayFirst = false;
  let monthFirst = false;
  for (const raw of cells) {
    const m = NUMERIC_DATE.exec(raw.trim());
    if (!m) continue;
    if (Number(m[1]) > 12) dayFirst = true;
    if (Number(m[2]) > 12) monthFirst = true;
  }
  if (dayFirst !== monthFirst) return dayFirst;
  return !/^en-US\b/i.test(navigator.language);
}

/** Read a date cell: YYYY-MM-DD (the export's format), D/M/Y or M/D/Y, or a spelled-out month. */
function parseDate(raw: string, dayFirst: boolean): ISODate | null {
  const s = raw.trim();
  let y: number;
  let m: number;
  let d: number;
  let match = ISO_DATE.exec(s);
  if (match) {
    [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else if ((match = NUMERIC_DATE.exec(s))) {
    const [a, b] = [Number(match[1]), Number(match[2])];
    [d, m] = dayFirst ? [a, b] : [b, a];
    y = match[3].length === 2 ? 2000 + Number(match[3]) : Number(match[3]);
  } else {
    // "Dec 26, 2026" or "26-Dec-2026". Without letters, Date.parse accepts too much.
    const t = Date.parse(s);
    if (!/[a-z]/i.test(s) || Number.isNaN(t)) return null;
    const parsed = new Date(t);
    [y, m, d] = [parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate()];
  }
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return toISO(date);
}

/** What makes two entries the same, for skipping ones already in the ledger. */
function identity(e: Entry): string {
  return [e.room, e.date, e.who, e.what, e.ts].join("\u0000");
}

type Column = (typeof CSV.columns)[number];

/** Turn CSV text into new entries, skipping rows already in `existing`. */
export function importCsv(text: string, existing: Entry[]): ImportResult {
  const t = STRINGS.import;
  const clean = text.replace(/^\uFEFF/, "");
  const rows = parseCsv(clean, detectDelimiter(clean));
  const isBlank = (r: string[]) => r.every((c) => c.trim() === "");
  const headerAt = rows.findIndex((r) => !isBlank(r));
  if (headerAt === -1) return { entries: [], duplicates: 0, problems: [], error: t.empty };

  const header = rows[headerAt].map(normalize);
  const col = (name: Column) => header.indexOf(name);
  const at = { account: col("account"), date: col("date"), who: col("who"), what: col("what"), logged: col("logged_at") };
  if (at.account < 0 || at.date < 0) return { entries: [], duplicates: 0, problems: [], error: t.noHeader };

  const rooms = roomLookup();
  const dayFirst = detectDayFirst(rows.slice(headerAt + 1).map((r) => r[at.date] ?? ""));
  const cell = (r: string[], i: number) => (i < 0 ? "" : (r[i] ?? "").trim());

  /** One row as a new entry, or the reason it can't be read. */
  const readRow = (r: string[], fallbackTs: number): Entry | string => {
    const account = cell(r, at.account);
    if (!account) return t.reasons.noAccount;
    const room = rooms.get(normalize(account));
    if (!room) return t.reasons.unknownAccount(account);
    const dateText = cell(r, at.date);
    if (!dateText) return t.reasons.noDate;
    const date = parseDate(dateText, dayFirst);
    if (!date) return t.reasons.badDate(dateText);
    const logged = Date.parse(cell(r, at.logged));
    return {
      id: newId(),
      room,
      date,
      who: cell(r, at.who),
      what: cell(r, at.what),
      ts: Number.isFinite(logged) ? logged : fallbackTs,
    };
  };

  // Each entry already in the ledger cancels out one identical row, so a
  // backup imported twice adds nothing, while identical rows within the file
  // (quick taps, or a sheet that rounded logged_at) are all kept.
  const already = new Map<string, number>();
  for (const e of existing) already.set(identity(e), (already.get(identity(e)) ?? 0) + 1);

  const entries: Entry[] = [];
  const problems: ImportProblem[] = [];
  let duplicates = 0;
  // Rows without a usable logged_at are stamped now, a millisecond apart, so they keep the file's order.
  const now = Date.now();

  for (let i = headerAt + 1; i < rows.length; i++) {
    if (isBlank(rows[i])) continue;
    const read = readRow(rows[i], now + i);
    if (typeof read === "string") {
      problems.push({ row: i + 1, reason: read });
      continue;
    }
    const key = identity(read);
    const left = already.get(key) ?? 0;
    if (left > 0) {
      already.set(key, left - 1);
      duplicates++;
      continue;
    }
    entries.push(read);
  }

  // Keep the file's order within each day: the export writes a day bottom to
  // top, so a later row sits higher. Only entries moved by hand get an `order`.
  const days = new Map<string, Entry[]>();
  for (const e of entries) {
    const day = `${e.room}\u0000${e.date}`;
    days.set(day, [...(days.get(day) ?? []), e]);
  }
  for (const day of days.values()) {
    const keys = day.map((e) => e.ts).sort((a, b) => a - b);
    for (let i = 1; i < keys.length; i++) {
      if (keys[i] <= keys[i - 1]) keys[i] = keys[i - 1] + 1;
    }
    day.forEach((e, i) => {
      if (keys[i] !== e.ts) e.order = keys[i];
    });
  }

  return { entries, duplicates, problems };
}
