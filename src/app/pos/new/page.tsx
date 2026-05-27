"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { peso, vol } from "@/lib/format";
import { PODocumentPicker } from "@/components/PODocumentPicker";
import type { PODocument } from "@/lib/types";

type LineDraft = {
  materialName: string;
  totalOrderedVolume: string;
  unitPrice: string;
  consumptionThresholdPercent: string;
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function emptyLine(threshold = 85): LineDraft {
  return {
    materialName: "",
    totalOrderedVolume: "",
    unitPrice: "",
    consumptionThresholdPercent: String(threshold),
  };
}

export default function NewPORequestPage() {
  const router = useRouter();
  const { role, customers, createPORequest } = useStore();

  const allowed = role === "owner" || role === "sales";

  const [customerMode, setCustomerMode] = useState<"existing" | "new">(
    "existing"
  );
  const [customerId, setCustomerId] = useState("");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");
  const [newCustomerNotifyEmail, setNewCustomerNotifyEmail] = useState("");
  const [newCustomerNotifyPhone, setNewCustomerNotifyPhone] = useState("");
  const [newCustomerThreshold, setNewCustomerThreshold] = useState("85");

  const [poNumber, setPoNumber] = useState("");
  const [dateReceived, setDateReceived] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [document, setDocument] = useState<PODocument | null>(null);
  const [lines, setLines] = useState<LineDraft[]>([emptyLine()]);

  const [error, setError] = useState<string | null>(null);

  if (!allowed) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Your role ({role}) cannot intake PO requests. Switch to{" "}
        <span className="font-medium">Sales</span> or{" "}
        <span className="font-medium">Owner</span> from the top-right.
      </div>
    );
  }

  function updateLine(i: number, patch: Partial<LineDraft>) {
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  function addLine() {
    const defaultThreshold =
      customerMode === "existing"
        ? customers.find((c) => c.id === customerId)?.defaultThresholdPercent ?? 85
        : Number(newCustomerThreshold) || 85;
    setLines((ls) => [...ls, emptyLine(defaultThreshold)]);
  }

  function removeLine(i: number) {
    setLines((ls) => (ls.length === 1 ? ls : ls.filter((_, idx) => idx !== i)));
  }

  function projectedValue(l: LineDraft) {
    const v = parseFloat(l.totalOrderedVolume);
    const p = parseFloat(l.unitPrice);
    if (isNaN(v) || isNaN(p)) return 0;
    return v * p;
  }
  const totalOrderValue = lines.reduce((s, l) => s + projectedValue(l), 0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const draft = {
        customer:
          customerMode === "existing"
            ? ({ kind: "existing", id: customerId } as const)
            : ({
                kind: "new",
                name: newCustomerName,
                contactEmail: newCustomerEmail || undefined,
                notificationEmail: newCustomerNotifyEmail || undefined,
                notificationPhone: newCustomerNotifyPhone || undefined,
                defaultThresholdPercent:
                  Number(newCustomerThreshold) || 85,
              } as const),
        poNumber,
        dateReceived,
        notes: notes || undefined,
        document,
        lines: lines.map((l) => ({
          materialName: l.materialName,
          totalOrderedVolume: parseFloat(l.totalOrderedVolume),
          unitPrice: parseFloat(l.unitPrice),
          consumptionThresholdPercent: parseFloat(l.consumptionThresholdPercent),
        })),
      };

      const { po } = createPORequest(draft);
      router.push(`/pos/${po.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-900">
          ← Back to dashboard
        </Link>
      </div>

      <h1 className="text-2xl font-semibold text-slate-900">
        New PO Request
      </h1>

      <form onSubmit={submit} className="space-y-6">
        {/* Customer */}
        <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Customer
          </h2>

          <div className="flex gap-2">
            <ModeButton
              active={customerMode === "existing"}
              onClick={() => setCustomerMode("existing")}
            >
              Existing customer
            </ModeButton>
            <ModeButton
              active={customerMode === "new"}
              onClick={() => setCustomerMode("new")}
            >
              + New customer
            </ModeButton>
          </div>

          {customerMode === "existing" ? (
            <Field label="Customer">
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="form-select"
              >
                <option value="">Select customer…</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Customer Name" className="col-span-2">
                <input
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="e.g. Pasig Concrete Works"
                  className="form-input"
                />
              </Field>
              <Field label="Contact Email">
                <input
                  type="email"
                  value={newCustomerEmail}
                  onChange={(e) => setNewCustomerEmail(e.target.value)}
                  placeholder="optional"
                  className="form-input"
                />
              </Field>
              <Field label="Default Threshold %">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={newCustomerThreshold}
                  onChange={(e) => setNewCustomerThreshold(e.target.value)}
                  className="form-input"
                />
              </Field>
              <Field label="Notification Email (alerts)">
                <input
                  type="email"
                  value={newCustomerNotifyEmail}
                  onChange={(e) => setNewCustomerNotifyEmail(e.target.value)}
                  placeholder="optional"
                  className="form-input"
                />
              </Field>
              <Field label="Notification Phone (SMS)">
                <input
                  value={newCustomerNotifyPhone}
                  onChange={(e) => setNewCustomerNotifyPhone(e.target.value)}
                  placeholder="+63917…"
                  className="form-input"
                />
              </Field>
            </div>
          )}
        </section>

        {/* PO Header */}
        <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            PO Header
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="PO Number (from customer)">
              <input
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                placeholder="e.g. ARG-2026-0021"
                className="form-input"
              />
            </Field>
            <Field label="Date Received">
              <input
                type="date"
                value={dateReceived}
                onChange={(e) => setDateReceived(e.target.value)}
                className="form-input"
              />
            </Field>
            <Field label="Notes" className="col-span-2">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Project, site, or any context — optional"
                className="form-input"
              />
            </Field>
            <div className="col-span-2">
              <PODocumentPicker value={document} onChange={setDocument} />
            </div>
          </div>
        </section>

        {/* Lines */}
        <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              PO Lines ({lines.length})
            </h2>
            <button
              type="button"
              onClick={addLine}
              className="text-xs text-slate-700 hover:text-slate-900 underline-offset-2 hover:underline"
            >
              + Add line
            </button>
          </div>

          <div className="space-y-3">
            {lines.map((line, i) => (
              <div
                key={i}
                className="rounded-md border border-slate-200 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Line {i + 1}
                  </span>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(i)}
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-3">
                  <Field label="Material" className="col-span-4">
                    <input
                      value={line.materialName}
                      onChange={(e) =>
                        updateLine(i, { materialName: e.target.value })
                      }
                      placeholder="e.g. Ready-mix concrete (4000 psi)"
                      className="form-input"
                    />
                  </Field>
                  <Field label="Total Volume (cu.m)">
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      value={line.totalOrderedVolume}
                      onChange={(e) =>
                        updateLine(i, { totalOrderedVolume: e.target.value })
                      }
                      placeholder="0.000"
                      className="form-input"
                    />
                  </Field>
                  <Field label="Unit Price (₱)">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={line.unitPrice}
                      onChange={(e) =>
                        updateLine(i, { unitPrice: e.target.value })
                      }
                      placeholder="0.00"
                      className="form-input"
                    />
                  </Field>
                  <Field label="Threshold %">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={line.consumptionThresholdPercent}
                      onChange={(e) =>
                        updateLine(i, {
                          consumptionThresholdPercent: e.target.value,
                        })
                      }
                      className="form-input"
                    />
                  </Field>
                  <Field label="Line Value">
                    <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900">
                      {peso(projectedValue(line))}
                    </div>
                  </Field>
                </div>
                {line.totalOrderedVolume && line.unitPrice ? (
                  <div className="text-xs text-slate-500">
                    {vol(parseFloat(line.totalOrderedVolume) || 0)} ×{" "}
                    {peso(parseFloat(line.unitPrice) || 0)} ={" "}
                    <span className="font-medium text-slate-700">
                      {peso(projectedValue(line))}
                    </span>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end border-t border-slate-200 pt-3 text-sm">
            <span className="text-slate-600 mr-3">Total PO value</span>
            <span className="text-lg font-semibold text-slate-900">
              {peso(totalOrderValue)}
            </span>
          </div>
        </section>

        {error && (
          <div className="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <Link
            href="/"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Create PO Request
          </button>
        </div>
      </form>

      <style>{`
        .form-input {
          width: 100%;
          border-radius: 0.375rem;
          border: 1px solid rgb(203 213 225);
          background: white;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          color: rgb(15 23 42);
        }
        .form-input:focus { outline: 2px solid rgb(15 23 42); outline-offset: -1px; }
        .form-select {
          width: 100%;
          border-radius: 0.375rem;
          border: 1px solid rgb(203 213 225);
          background: white;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          color: rgb(15 23 42);
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </span>
      {children}
    </label>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-3 py-1.5 text-sm font-medium ${
        active
          ? "bg-slate-900 text-white"
          : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}
