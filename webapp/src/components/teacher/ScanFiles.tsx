"use client";

import { useRef, useState } from "react";
import Icon from "@/components/Icon";
import { MAX_SCAN_FILES, openScanFile, SCAN_ACCEPT, turnScanFile, type ScanFile } from "@/lib/scanFiles";

/** Chooses the pages to scan: add several at once or a few at a time, put them in order, take one out. */
export default function ScanFiles({ files, onChange, disabled, onError }: {
  files: ScanFile[];
  onChange: (update: (prev: ScanFile[]) => ScanFile[]) => void;
  disabled: boolean;
  onError: (message: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [opening, setOpening] = useState(false);

  async function add(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = ""; // so the same file can be picked again after removing it
    if (picked.length === 0) return;
    onError(null);
    setOpening(true);
    const fresh = picked.filter((p) => !files.some((f) => f.file.name === p.name && f.file.size === p.size && f.file.lastModified === p.lastModified));
    const room = MAX_SCAN_FILES - files.length;
    const problems: string[] = [];
    for (const file of fresh.slice(0, room)) {
      try {
        const opened = await openScanFile(file);
        onChange((prev) => [...prev, opened]);
      } catch (err) {
        problems.push(err instanceof Error ? err.message : `${file.name} could not be opened.`);
      }
    }
    if (fresh.length < picked.length) problems.push("A file you already added was skipped.");
    if (fresh.length > room) problems.push(`Only ${MAX_SCAN_FILES} pages fit in one scan, so ${fresh.length - room} were left out.`);
    if (problems.length) onError(problems.join(" "));
    setOpening(false);
  }

  const move = (from: number, by: -1 | 1) =>
    onChange((prev) => {
      const next = [...prev];
      const [page] = next.splice(from, 1);
      next.splice(from + by, 0, page);
      return next;
    });

  async function turn(page: ScanFile) {
    const turned = await turnScanFile(page, 90);
    onChange((prev) => prev.map((p) => (p.id === page.id ? turned : p)));
  }

  const full = files.length >= MAX_SCAN_FILES;
  return (
    <div className="scan-files">
      <input ref={input} type="file" multiple hidden accept={SCAN_ACCEPT} aria-label="Photos or PDF to scan" onChange={add} />
      {files.length > 0 && (
        <ol className="scan-pages" aria-label="Pages to scan, in order">
          {files.map((f, i) => (
            <li key={f.id} className="scan-page">
              <div className="scan-thumb">
                {f.kind === "image" ? <img src={f.preview} alt="" /> : <span className="scan-pdf">PDF</span>}
                <b className="scan-num">{i + 1}</b>
                <button type="button" className="scan-x" disabled={disabled} aria-label={`Remove page ${i + 1}, ${f.name}`} onClick={() => onChange((prev) => prev.filter((p) => p.id !== f.id))}>
                  <Icon name="close" size={14} />
                </button>
              </div>
              <span className="scan-name" title={f.name}>{f.name}</span>
              {f.small && <span className="scan-small">Small photo: may be misread</span>}
              {(files.length > 1 || f.kind === "image") && (
                <span className="scan-move">
                  {f.kind === "image" && <button type="button" disabled={disabled} aria-label={`Turn page ${i + 1}`} title="Turn" onClick={() => void turn(f)}>↻</button>}
                  <button type="button" disabled={disabled || i === 0} aria-label={`Move page ${i + 1} earlier`} onClick={() => move(i, -1)}>←</button>
                  <button type="button" disabled={disabled || i === files.length - 1} aria-label={`Move page ${i + 1} later`} onClick={() => move(i, 1)}>→</button>
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
      <div className="row" style={{ gap: "0.55rem", flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" className="btn btn-ghost" disabled={disabled || opening || full} onClick={() => input.current?.click()}>
          {opening ? "Opening..." : files.length ? "Add more pages" : "Choose photos or PDF"}
        </button>
        {files.length > 0 && <small className="muted">{files.length} of {MAX_SCAN_FILES} added. Put them in the order of the paper.</small>}
      </div>
    </div>
  );
}
