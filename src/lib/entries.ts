/**
 * Entry data model: persistence + pure selectors.
 *
 * State management lives in the useEntries hook; this module provides the
 * framework-free pieces (load/save, id generation, and query helpers) so the
 * logic is testable and reusable.
 */
import type { Entry, EntryChanges, ISODate, RoomKey } from "../types";
import { STORAGE_KEYS } from "../constants/config";
import { storage } from "./storage";
import { fromISO } from "./date";

/* ---------- persistence ---------- */

export function loadEntries(): Entry[] {
  try {
    const raw = storage.get(STORAGE_KEYS.entries);
    const entries = raw ? (JSON.parse(raw) as Entry[]) : [];
    reserveIds(entries);
    return entries;
  } catch {
    return [];
  }
}

export function saveEntries(entries: Entry[]): void {
  storage.set(STORAGE_KEYS.entries, JSON.stringify(entries));
}

/* ---------- id generation ---------- */

let counter = Date.now();
export function newId(): string {
  return String(counter++);
}

/**
 * Keep new ids above the stored ones. An import can hand out ids faster than
 * the clock moves, so a quick restart could otherwise reuse one.
 */
function reserveIds(entries: Entry[]): void {
  for (const e of entries) {
    const n = Number(e.id);
    if (Number.isFinite(n) && n >= counter) counter = n + 1;
  }
}

/** Build a new entry record (trims user strings). */
export function makeEntry(
  room: RoomKey,
  who: string,
  what: string,
  date: ISODate,
): Entry {
  return {
    id: newId(),
    room,
    date,
    who: who.trim(),
    what: what.trim(),
    ts: Date.now(),
  };
}

/** Apply the user's edits to an entry (trims user strings). */
export function applyChanges(entry: Entry, changes: EntryChanges): Entry {
  return {
    ...entry,
    who: changes.who.trim(),
    what: changes.what.trim(),
    date: changes.date,
  };
}

/* ---------- ordering ---------- */

/** The number an entry is ordered by within its day: its position once moved, else when it was logged. */
export function sortKey(e: Entry): number {
  return e.order ?? e.ts;
}

/** Display order within a day: top of the list first. */
export function compareDisplay(a: Entry, b: Entry): number {
  return sortKey(b) - sortKey(a) || (b.id > a.id ? 1 : b.id < a.id ? -1 : 0);
}

/**
 * Move an entry one place up (`step` -1) or down (+1) within its room and day.
 * The day's entries swap positions and keep the same set of sort keys, so
 * entries logged later still land on top.
 */
export function moveEntry(entries: Entry[], id: string, step: -1 | 1): Entry[] {
  const target = entries.find((e) => e.id === id);
  if (!target) return entries;
  const day = entries
    .filter((e) => e.room === target.room && e.date === target.date)
    .sort(compareDisplay);
  const from = day.findIndex((e) => e.id === id);
  const to = from + step;
  if (to < 0 || to >= day.length) return entries;

  // Keys in display order (high to low), made strictly decreasing so ties can't undo the move.
  const keys = day.map(sortKey);
  for (let i = 1; i < keys.length; i++) {
    if (keys[i] >= keys[i - 1]) keys[i] = keys[i - 1] - 1;
  }
  [day[from], day[to]] = [day[to], day[from]];
  const position = new Map(day.map((e, i) => [e.id, keys[i]]));
  return entries.map((e) => (position.has(e.id) ? { ...e, order: position.get(e.id) } : e));
}

/* ---------- selectors (pure) ---------- */

/** Entries for a single room. */
export function byRoom(entries: Entry[], room: RoomKey): Entry[] {
  return entries.filter((e) => e.room === room);
}

/** Entries for a room on a specific day, in display order (top first). */
export function byRoomAndDay(
  entries: Entry[],
  room: RoomKey,
  date: ISODate,
): Entry[] {
  return entries
    .filter((e) => e.room === room && e.date === date)
    .sort(compareDisplay);
}

/** Count per room across all entries. */
export function countsByRoom(entries: Entry[]): Record<RoomKey, number> {
  const counts: Record<RoomKey, number> = { receipts: 0, tongue: 0, L: 0 };
  for (const e of entries) {
    if (e.room in counts) counts[e.room]++;
  }
  return counts;
}

/** Count of entries in the same month as `ref` (default: now). */
export function countInMonth(entries: Entry[], ref: Date = new Date()): number {
  return entries.filter((e) => {
    const d = fromISO(e.date);
    return d.getMonth() === ref.getMonth() && d.getFullYear() === ref.getFullYear();
  }).length;
}

/**
 * Weekly counts for the last `weeks` buckets, oldest → newest.
 * Used by Taking the L's crashing chart.
 */
export function weeklyCounts(entries: Entry[], weeks = 8): number[] {
  const now = new Date();
  const buckets: number[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const end = new Date(now);
    end.setDate(now.getDate() - w * 7);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    const startMid = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const endMid = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    const count = entries.filter((e) => {
      const d = fromISO(e.date);
      return d >= startMid && d <= endMid;
    }).length;
    buckets.push(count);
  }
  return buckets;
}
