import { useState } from "react";
import type { ISODate, Palette } from "../types";
import { STRINGS } from "../constants/strings";
import { S } from "../styles/styles";
import { useBackLayer } from "../hooks/useBackLayer";
import { Calendar } from "./Calendar";

/**
 * The bar at the bottom of the screen while entries are selected: how many,
 * select all, and the actions for all of them at once.
 */
export function SelectionBar({
  count,
  total,
  date,
  accent,
  onSelectAll,
  onClear,
  onMoveTo,
  onDelete,
  palette,
}: {
  count: number;
  /** Entries on the day, for "Select all". */
  total: number;
  /** The day the entries are on now. */
  date: ISODate;
  accent: string;
  onSelectAll: () => void;
  onClear: () => void;
  onMoveTo: (date: ISODate) => void;
  onDelete: () => void;
  palette: Palette;
}) {
  const [showCal, setShowCal] = useState(false);
  useBackLayer(showCal, () => setShowCal(false));

  const button = { ...S.textBtn, ...S.selAction, borderColor: palette.line };

  return (
    <div
      className="selbar"
      role="toolbar"
      aria-label={STRINGS.select.ariaBar}
      style={{ ...S.selBar, background: palette.paper, borderColor: palette.line }}
    >
      <div style={S.selHead}>
        <button
          className="ghost"
          style={{ ...S.closeBtn, color: palette.dim }}
          onClick={onClear}
          aria-label={STRINGS.select.ariaClear}
        >
          ✕
        </button>
        <span style={S.selCount}>{STRINGS.select.count(count)}</span>
        <span style={S.spacer} />
        {count < total && (
          <button className="ghost textbtn" style={{ ...S.textBtn, borderColor: palette.line }} onClick={onSelectAll}>
            {STRINGS.select.all}
          </button>
        )}
      </div>

      {showCal && (
        <Calendar
          date={date}
          palette={palette}
          onPick={(d) => {
            setShowCal(false);
            onMoveTo(d);
          }}
        />
      )}

      <div style={S.selActions}>
        <button
          className="ghost textbtn"
          style={{ ...button, borderColor: showCal ? accent : palette.line }}
          onClick={() => setShowCal((v) => !v)}
          aria-expanded={showCal}
        >
          {STRINGS.select.changeDate}
        </button>
        <button className="ghost textbtn" style={button} onClick={onDelete}>
          {STRINGS.select.delete}
        </button>
      </div>
    </div>
  );
}
