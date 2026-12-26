/**
 * useEntries — owns the entries collection, its persistence, and the actions
 * to mutate it. Components consume this rather than touching storage directly.
 */
import { useCallback, useEffect, useState } from "react";
import type { Entry, EntryChanges, ISODate, RoomKey } from "../types";
import {
  loadEntries,
  saveEntries,
  makeEntry,
  applyChanges,
  moveEntry as moveInDay,
} from "../lib/entries";

export interface UseEntries {
  entries: Entry[];
  addEntry: (room: RoomKey, who: string, what: string, date: ISODate) => void;
  updateEntry: (id: string, changes: EntryChanges) => void;
  /** File several entries under another day. */
  moveToDate: (ids: string[], date: ISODate) => void;
  /** Move an entry one place up (-1) or down (+1) within its day. */
  moveEntry: (id: string, step: -1 | 1) => void;
  deleteEntries: (ids: string[]) => void;
  /** Put entries back as they were: re-adds deleted ones, reverts changed ones (undo). */
  restoreEntries: (previous: Entry[]) => void;
  importEntries: (added: Entry[]) => void;
}

export function useEntries(): UseEntries {
  const [entries, setEntries] = useState<Entry[]>(loadEntries);

  // Persist on every change. Storage is offline + synchronous-safe.
  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  const addEntry = useCallback(
    (room: RoomKey, who: string, what: string, date: ISODate) => {
      setEntries((prev) => [...prev, makeEntry(room, who, what, date)]);
    },
    [],
  );

  const updateEntry = useCallback((id: string, changes: EntryChanges) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? applyChanges(e, changes) : e)));
  }, []);

  const moveToDate = useCallback((ids: string[], date: ISODate) => {
    const moving = new Set(ids);
    setEntries((prev) => prev.map((e) => (moving.has(e.id) ? { ...e, date } : e)));
  }, []);

  const moveEntry = useCallback((id: string, step: -1 | 1) => {
    setEntries((prev) => moveInDay(prev, id, step));
  }, []);

  const deleteEntries = useCallback((ids: string[]) => {
    const gone = new Set(ids);
    setEntries((prev) => prev.filter((e) => !gone.has(e.id)));
  }, []);

  const restoreEntries = useCallback((previous: Entry[]) => {
    const before = new Map(previous.map((e) => [e.id, e]));
    setEntries((prev) => {
      const present = new Set(prev.map((e) => e.id));
      return [
        ...prev.map((e) => before.get(e.id) ?? e),
        ...previous.filter((e) => !present.has(e.id)),
      ];
    });
  }, []);

  const importEntries = useCallback((added: Entry[]) => {
    setEntries((prev) => [...prev, ...added]);
  }, []);

  return {
    entries,
    addEntry,
    updateEntry,
    moveToDate,
    moveEntry,
    deleteEntries,
    restoreEntries,
    importEntries,
  };
}
