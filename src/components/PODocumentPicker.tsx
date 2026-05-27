"use client";

import { useRef, useState } from "react";
import type { PODocument } from "@/lib/types";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB — leaves room in localStorage
const ACCEPT = "application/pdf,image/png,image/jpeg,image/webp";

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function isPDF(mime: string) {
  return mime === "application/pdf";
}

export function isImage(mime: string) {
  return mime.startsWith("image/");
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error ?? new Error("Failed to read file"));
    r.readAsDataURL(file);
  });
}

type Props = {
  /** The currently attached document (if any). */
  value: PODocument | null | undefined;
  /** Called with the new document (or null to clear). */
  onChange: (next: PODocument | null) => void;
  /** Optional label override. */
  label?: string;
};

export function PODocumentPicker({ value, onChange, label }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File | null | undefined) {
    setError(null);
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError(
        `${file.name} is ${formatBytes(
          file.size
        )} — max ${formatBytes(MAX_BYTES)}.`
      );
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await readAsDataURL(file);
      onChange({
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        dataUrl,
        uploadedAt: new Date().toISOString(),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="text-xs font-medium text-slate-600 mb-1">
        {label ?? "PO Document (PDF or image)"}
      </div>
      {value ? (
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-slate-900 truncate">
              {value.filename}
            </div>
            <div className="text-xs text-slate-500">
              {value.mimeType} · {formatBytes(value.size)}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={value.dataUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white"
            >
              Open
            </a>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="block w-full rounded-md border border-dashed border-slate-300 bg-white px-4 py-6 text-sm text-slate-600 hover:border-slate-400 hover:bg-slate-50"
        >
          {busy ? "Uploading…" : "+ Attach PO file (PDF, JPG, PNG, WebP — up to 4 MB)"}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          handleFile(f);
          // reset so the same file can be picked again after Remove
          e.target.value = "";
        }}
      />
      {error && (
        <div className="mt-2 text-xs text-red-700">{error}</div>
      )}
    </div>
  );
}
