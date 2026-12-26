import { useEffect, useRef } from "react";
import type { Entry, Palette, RoomConfig } from "../types";
import { STRINGS } from "../constants/strings";
import { HAPTIC_MS } from "../constants/config";
import { S } from "../styles/styles";

/** How long a press must last to count as press-and-hold (ms). */
const HOLD_MS = 450;
/** A finger that moves further than this is scrolling, not holding (px). */
const MOVE_TOLERANCE = 10;

/**
 * One entry in the day's list. Tap opens it for editing (or, while selecting,
 * adds or removes it); press and hold starts selecting several.
 */
export function EntryRow({
  entry,
  config,
  palette,
  selecting,
  selected,
  onTap,
  onHold,
}: {
  entry: Entry;
  config: RoomConfig;
  palette: Palette;
  selecting: boolean;
  selected: boolean;
  onTap: () => void;
  onHold: () => void;
}) {
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  const held = useRef(false);

  const cancel = () => {
    window.clearTimeout(timer.current);
    start.current = null;
  };
  useEffect(() => cancel, []);

  const hold = () => {
    cancel();
    if (held.current) return;
    held.current = true;
    navigator.vibrate?.(HAPTIC_MS);
    onHold();
  };

  return (
    <button
      className="row"
      style={{
        ...S.row,
        background: selected ? `color-mix(in srgb, ${config.accent} 16%, ${palette.paper})` : palette.paper,
        boxShadow: selected ? `inset 0 0 0 1.5px ${config.accent}` : "none",
      }}
      aria-pressed={selecting ? selected : undefined}
      onPointerDown={(e) => {
        held.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        timer.current = window.setTimeout(hold, HOLD_MS);
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > MOVE_TOLERANCE) cancel();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => {
        // Android's long-press menu, or a right-click: select instead.
        e.preventDefault();
        hold();
      }}
      onClick={() => {
        if (held.current) {
          held.current = false; // the hold already acted
          return;
        }
        onTap();
      }}
    >
      <span style={{ ...S.rowBar, background: config.accent }} />
      <span style={S.rowBody}>
        {entry.who && <b style={{ color: config.accent }}>{entry.who}</b>}
        {entry.who && entry.what && " — "}
        {entry.what || (!entry.who && <i style={{ color: palette.dim }}>{STRINGS.log.detailFallback}</i>)}
      </span>
      {selecting ? (
        <span
          aria-hidden
          style={{
            ...S.check,
            borderColor: selected ? config.accent : palette.dim,
            background: selected ? config.accent : "none",
          }}
        >
          {selected ? "✓" : ""}
        </span>
      ) : (
        <span style={{ ...S.rowEdit, color: palette.dim }} aria-hidden>
          ✎
        </span>
      )}
    </button>
  );
}
