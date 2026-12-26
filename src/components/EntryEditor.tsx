import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Entry, EntryChanges, ISODate, Palette, RoomConfig } from "../types";
import { STRINGS } from "../constants/strings";
import { S } from "../styles/styles";
import { prettyDate } from "../lib/date";
import { useBackLayer } from "../hooks/useBackLayer";
import { AutoTextarea } from "./ui/AutoTextarea";
import { Calendar } from "./Calendar";

/**
 * Edits one entry in place in the day's list. Every change saves as it is
 * made, so there is no Save button: a tap anywhere else, Enter or back closes
 * the editor. Moving and deleting also apply at once.
 */
export function EntryEditor({
  config,
  entry,
  canMoveUp,
  canMoveDown,
  onChange,
  onDone,
  onDelete,
  onMove,
  palette,
}: {
  config: RoomConfig;
  entry: Entry;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onChange: (changes: EntryChanges) => void;
  onDone: () => void;
  onDelete: () => void;
  onMove: (step: -1 | 1) => void;
  palette: Palette;
}) {
  const [who, setWho] = useState(entry.who);
  const [what, setWhat] = useState(entry.what);
  const [showCal, setShowCal] = useState(false);
  const [saved, setSaved] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useBackLayer(showCal, () => setShowCal(false));

  // A tap anywhere outside the editor closes it. Capture phase, so tapping
  // another entry closes this one and then opens that one.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) onDoneRef.current();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  const save = (next: { who?: string; what?: string; date?: ISODate }) => {
    const nextWho = next.who ?? who;
    onChange({
      // The Receipts always needs a "who": while the box is empty, the saved name stays.
      who: config.needsWho && !nextWho.trim() ? entry.who : nextWho,
      what: next.what ?? what,
      date: next.date ?? entry.date,
    });
    setSaved(true);
  };

  const doneOnEnter = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onDone();
    }
  };

  const field = { ...S.input, background: palette.ink, borderColor: palette.line, color: palette.text };
  const outline = { borderColor: palette.line };

  return (
    <div ref={boxRef} style={{ ...S.editor, background: palette.paper }}>
      {config.needsWho && (
        <input
          className="fld"
          style={field}
          value={who}
          onChange={(e) => {
            setWho(e.target.value);
            save({ who: e.target.value });
          }}
          placeholder={config.placeholderWho}
          aria-label={config.placeholderWho}
          onKeyDown={doneOnEnter}
          enterKeyHint="done"
        />
      )}
      <AutoTextarea
        className="fld"
        style={field}
        value={what}
        onChange={(e) => {
          setWhat(e.target.value);
          save({ what: e.target.value });
        }}
        placeholder={config.placeholderWhat}
        aria-label={config.placeholderWhat}
        onKeyDown={doneOnEnter}
        enterKeyHint="done"
        focusOnMount
      />

      <button
        className="ghost editdate"
        style={{ ...S.editDate, borderColor: showCal ? config.accent : palette.line }}
        onClick={() => setShowCal((v) => !v)}
        aria-label={`${STRINGS.edit.ariaDate}: ${prettyDate(entry.date)}`}
        aria-expanded={showCal}
      >
        <span style={{ color: config.accent }} aria-hidden>
          ▦
        </span>
        {prettyDate(entry.date)}
        <span style={{ color: config.accent }} aria-hidden>
          {showCal ? "▴" : "▾"}
        </span>
      </button>
      {showCal && (
        <Calendar
          date={entry.date}
          palette={palette}
          onPick={(d) => {
            setShowCal(false);
            if (d !== entry.date) save({ date: d });
          }}
        />
      )}

      <div style={S.editActions}>
        <button
          className="ghost iconbtn"
          style={{ ...S.iconBtn, ...outline }}
          onClick={() => onMove(-1)}
          disabled={!canMoveUp}
          aria-label={STRINGS.edit.moveUp}
          title={STRINGS.edit.moveUp}
        >
          ↑
        </button>
        <button
          className="ghost iconbtn"
          style={{ ...S.iconBtn, ...outline }}
          onClick={() => onMove(1)}
          disabled={!canMoveDown}
          aria-label={STRINGS.edit.moveDown}
          title={STRINGS.edit.moveDown}
        >
          ↓
        </button>
        <button className="ghost textbtn" style={{ ...S.textBtn, ...outline, color: palette.dim }} onClick={onDelete}>
          {STRINGS.edit.delete}
        </button>
        <span style={S.spacer} />
        {saved && <span style={{ ...S.savedNote, color: palette.dim }}>{STRINGS.edit.saved}</span>}
      </div>
    </div>
  );
}
