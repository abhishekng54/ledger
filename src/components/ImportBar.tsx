import { useRef, useState, type ChangeEvent } from "react";
import { Capacitor } from "@capacitor/core";
import type { Entry, Palette } from "../types";
import { STRINGS } from "../constants/strings";
import { S } from "../styles/styles";
import { importCsv, readTextFile, type ImportResult } from "../lib/csvImport";

/** How many unreadable rows the summary names before "and N more". */
const PROBLEMS_SHOWN = 3;

interface Outcome {
  message: string;
  /** Ids of the entries just added, while the import can still be undone. */
  added: string[];
}

function summarize(result: ImportResult): string {
  const t = STRINGS.import;
  if (result.error) return result.error;
  const { entries, duplicates, problems } = result;
  if (entries.length === 0 && duplicates === 0 && problems.length === 0) return t.noEntries;

  const parts = [entries.length > 0 ? t.imported(entries.length) : t.nothingImported];
  if (duplicates > 0) parts.push(t.duplicates(duplicates));
  if (problems.length > 0) {
    const named = problems.slice(0, PROBLEMS_SHOWN).map((p) => t.problem(p.row, p.reason));
    const rest = problems.length - named.length;
    if (rest > 0) named.push(t.more(rest));
    parts.push(t.problems(problems.length, named.join(", ")));
  }
  return parts.join(" ");
}

/** Import from a CSV file picked on the device, with a summary and an undo. */
export function ImportBar({
  entries,
  onImport,
  onUndo,
  palette,
}: {
  entries: Entry[];
  onImport: (added: Entry[]) => void;
  onUndo: (ids: string[]) => void;
  palette: Palette;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same file again still fires
    if (!file) return;
    setBusy(true);
    try {
      const result = importCsv(await readTextFile(file), entries);
      if (result.entries.length > 0) onImport(result.entries);
      setOutcome({ message: summarize(result), added: result.entries.map((x) => x.id) });
    } catch {
      setOutcome({ message: STRINGS.import.unreadable, added: [] });
    } finally {
      setBusy(false);
    }
  };

  const undo = (ids: string[]) => {
    onUndo(ids);
    setOutcome({ message: STRINGS.import.undone(ids.length), added: [] });
  };

  return (
    <div style={S.exportBar}>
      <button
        className="ghost exp"
        style={{ ...S.expBtn, background: palette.paper, borderColor: palette.line, color: palette.text }}
        onClick={() => fileRef.current?.click()}
        disabled={busy}
      >
        {busy ? STRINGS.import.busy : STRINGS.import.button}
      </button>
      {/* On Android, CSV files carry several different types, so accept any file and check its contents. */}
      <input
        ref={fileRef}
        type="file"
        accept={Capacitor.isNativePlatform() ? undefined : ".csv,text/csv"}
        onChange={onFile}
        hidden
      />
      {outcome ? (
        <div role="status" style={{ ...S.importNote, borderColor: palette.line, color: palette.text }}>
          <span style={S.importText}>
            {outcome.message}{" "}
            {outcome.added.length > 0 && (
              <button className="ghost" style={S.linkBtn} onClick={() => undo(outcome.added)}>
                {STRINGS.import.undo}
              </button>
            )}
          </span>
          <button
            className="ghost"
            style={{ ...S.closeBtn, color: palette.dim }}
            onClick={() => setOutcome(null)}
            aria-label={STRINGS.import.ariaDismiss}
          >
            ✕
          </button>
        </div>
      ) : (
        <span style={{ ...S.expMeta, color: palette.dim }}>{STRINGS.import.meta}</span>
      )}
    </div>
  );
}
