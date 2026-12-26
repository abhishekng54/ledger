import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import type { Entry, EntryChanges, ISODate, Palette, RoomConfig } from "../types";
import { STRINGS } from "../constants/strings";
import { HAPTIC_MS } from "../constants/config";
import { S } from "../styles/styles";
import { isToday, prettyDate } from "../lib/date";
import { selectVoiceLine } from "../lib/voice";
import { useBackLayer } from "../hooks/useBackLayer";
import { Calendar } from "./Calendar";
import { EntryEditor } from "./EntryEditor";
import { EntryRow } from "./EntryRow";
import { SelectionBar } from "./SelectionBar";
import { AutoTextarea } from "./ui/AutoTextarea";
import { Toast, type ToastState } from "./ui/Toast";

interface Stub {
  line: string;
  t: number;
}

export function LogTab({
  config,
  date,
  setDate,
  dayEntries,
  onAdd,
  onUpdate,
  onMoveToDate,
  onMove,
  onDelete,
  onRestore,
  palette,
}: {
  config: RoomConfig;
  date: ISODate;
  setDate: (d: ISODate) => void;
  dayEntries: Entry[];
  onAdd: (room: RoomConfig["key"], who: string, what: string, date: ISODate) => void;
  onUpdate: (id: string, changes: EntryChanges) => void;
  onMoveToDate: (ids: string[], date: ISODate) => void;
  onMove: (id: string, step: -1 | 1) => void;
  onDelete: (ids: string[]) => void;
  onRestore: (previous: Entry[]) => void;
  palette: Palette;
}) {
  const [who, setWho] = useState("");
  const [what, setWhat] = useState("");
  const [stub, setStub] = useState<Stub | null>(null);
  const [showCal, setShowCal] = useState(false);
  const [bump, setBump] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [toast, setToast] = useState<ToastState | null>(null);
  const whoRef = useRef<HTMLInputElement>(null);

  const today = isToday(date);
  const dayCount = dayEntries.length;
  // Only entries still on this day's list can be in edit or selected.
  const editing = dayEntries.some((e) => e.id === editingId);
  const picked = dayEntries.filter((e) => selected.has(e.id));
  const selecting = picked.length > 0;

  useBackLayer(showCal, () => setShowCal(false));
  useBackLayer(editing, () => setEditingId(null));
  useBackLayer(selecting, () => setSelected(new Set()));

  const fire = () => {
    // Receipts requires a "who"; nudge focus instead of logging an empty offender.
    if (config.needsWho && !who.trim()) {
      whoRef.current?.focus();
      return;
    }

    let line: string;
    if (config.needsWho) {
      const priorForWho = dayEntries.filter(
        (e) => e.who.toLowerCase() === who.trim().toLowerCase(),
      ).length;
      line = selectVoiceLine(config.key, priorForWho + 1, who.trim(), 1);
    } else {
      // Others escalate only sometimes, so the joke doesn't get stale.
      line = selectVoiceLine(config.key, dayCount + 1, undefined, 0.55);
    }

    onAdd(config.key, who, what, date);
    setStub({ line, t: Date.now() });
    setBump((b) => b + 1);
    setWho("");
    setWhat("");
    navigator.vibrate?.(HAPTIC_MS);
  };

  // Enter logs; Shift+Enter adds a line break in the detail box.
  const fireOnEnter = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      fire();
    }
  };

  /** Notice with an Undo that puts `previous` back as it was. */
  const undoable = (message: string, previous: Entry[]) =>
    setToast({ message, action: { label: STRINGS.edit.undo, run: () => onRestore(previous) } });

  const change = (entry: Entry, changes: EntryChanges) => {
    onUpdate(entry.id, changes);
    if (changes.date !== entry.date) {
      // It now lives on another day, so it leaves this list.
      setEditingId(null);
      undoable(STRINGS.edit.movedTo(1, prettyDate(changes.date)), [entry]);
    }
  };

  const remove = (gone: Entry[]) => {
    onDelete(gone.map((e) => e.id));
    setEditingId(null);
    setSelected(new Set());
    undoable(STRINGS.edit.deleted(gone.length), gone);
  };

  const moveTo = (moving: Entry[], d: ISODate) => {
    if (d === date) return;
    onMoveToDate(moving.map((e) => e.id), d);
    setSelected(new Set());
    undoable(STRINGS.edit.movedTo(moving.length, prettyDate(d)), moving);
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div style={selecting ? S.selRoom : undefined}>
      {/* Date selector — clearly tappable, opens the calendar */}
      <button
        className="ghost datebtn"
        style={{ ...S.dateBtn, background: palette.paper, borderColor: showCal ? config.accent : palette.line }}
        onClick={() => setShowCal((v) => !v)}
      >
        <span style={{ ...S.calIcon, borderColor: config.accent, color: config.accent }} aria-hidden>
          ▦
        </span>
        <span style={S.dateTextWrap}>
          <span style={{ ...S.dateLbl, color: palette.dim }}>
            {today ? STRINGS.calendar.labelToday : STRINGS.calendar.labelOtherDay}
          </span>
          <span style={S.dateVal}>{prettyDate(date)}</span>
        </span>
        <span style={{ ...S.dateCaret, color: config.accent }}>{showCal ? "▴" : "▾"}</span>
      </button>
      {showCal && (
        <Calendar
          date={date}
          palette={palette}
          onPick={(d) => {
            setDate(d);
            setShowCal(false);
            setStub(null);
            setEditingId(null);
            setSelected(new Set());
          }}
        />
      )}

      {/* The big one-tap button */}
      <div style={S.bigWrap}>
        <button key={bump} className="bigbtn" style={S.bigBtn} onClick={fire}>
          <span style={S.bigPlus}>+</span>
          <span style={S.bigVerb}>{config.verb}</span>
        </button>
        <div style={{ ...S.bigHint, color: palette.dim }}>
          {today ? STRINGS.log.hintToday : STRINGS.log.hintOtherDay(prettyDate(date))}
        </div>
      </div>

      {/* Optional details (after the tap — never blocks logging) */}
      <div style={S.fields}>
        {config.needsWho && (
          <input
            ref={whoRef}
            className="fld"
            style={{ ...S.input, background: palette.paper, borderColor: palette.line, color: palette.text }}
            value={who}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setWho(e.target.value)}
            placeholder={config.placeholderWho}
            onKeyDown={fireOnEnter}
            enterKeyHint="done"
          />
        )}
        <AutoTextarea
          className="fld"
          style={{ ...S.input, background: palette.paper, borderColor: palette.line, color: palette.text }}
          value={what}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setWhat(e.target.value)}
          placeholder={config.placeholderWhat}
          onKeyDown={fireOnEnter}
          enterKeyHint="done"
        />
      </div>

      {/* Voice line */}
      {stub && (
        <div key={stub.t} className="stub" style={{ ...S.stub, borderColor: palette.line }}>
          “{stub.line}”
        </div>
      )}

      {/* The day's log */}
      <div style={S.logHeadRow}>
        <span style={{ ...S.logHead, color: palette.dim }}>{prettyDate(date)}</span>
        <span style={{ ...S.logCount, color: palette.dim }}>
          {dayCount} {dayCount === 1 ? STRINGS.log.entryOne : STRINGS.log.entryMany}
        </span>
      </div>
      {dayEntries.length === 0 ? (
        <div style={{ ...S.empty, color: palette.dim }}>
          {today ? STRINGS.log.emptyToday : STRINGS.log.emptyPast}
        </div>
      ) : (
        <>
          <ul style={S.list}>
            {dayEntries.map((e, i) => (
              <li key={e.id}>
                {e.id === editingId && !selecting ? (
                  <EntryEditor
                    config={config}
                    entry={e}
                    canMoveUp={i > 0}
                    canMoveDown={i < dayEntries.length - 1}
                    onChange={(changes) => change(e, changes)}
                    onDone={() => setEditingId(null)}
                    onDelete={() => remove([e])}
                    onMove={(step) => onMove(e.id, step)}
                    palette={palette}
                  />
                ) : (
                  <EntryRow
                    entry={e}
                    config={config}
                    palette={palette}
                    selecting={selecting}
                    selected={selected.has(e.id)}
                    onTap={() => (selecting ? toggle(e.id) : setEditingId(e.id))}
                    onHold={() => {
                      setEditingId(null);
                      toggle(e.id);
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
          {!editing && !selecting && (
            <div style={{ ...S.listHint, color: palette.dim }}>{STRINGS.log.hintEdit}</div>
          )}
        </>
      )}

      {selecting && (
        <SelectionBar
          count={picked.length}
          total={dayEntries.length}
          date={date}
          accent={config.accent}
          onSelectAll={() => setSelected(new Set(dayEntries.map((e) => e.id)))}
          onClear={() => setSelected(new Set())}
          onMoveTo={(d) => moveTo(picked, d)}
          onDelete={() => remove(picked)}
          palette={palette}
        />
      )}
      <Toast toast={toast} onDismiss={() => setToast(null)} palette={palette} />
    </div>
  );
}
