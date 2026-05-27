"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { peso, vol, pct } from "@/lib/format";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function NewDeliveryPage() {
  const router = useRouter();
  const {
    role,
    customers,
    pos,
    lines,
    consumptionForLine,
    addDR,
  } = useStore();

  const [customerId, setCustomerId] = useState("");
  const [poId, setPoId] = useState("");
  const [lineId, setLineId] = useState("");
  const [drNumber, setDrNumber] = useState("");
  const [drDate, setDrDate] = useState(todayISO());
  const [volume, setVolume] = useState<string>("");
  const [driver, setDriver] = useState("");
  const [truck, setTruck] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const allowed = role === "owner" || role === "sales";

  const filteredPOs = useMemo(
    () => pos.filter((p) => p.customerId === customerId && p.status !== "closed"),
    [pos, customerId]
  );
  const filteredLines = useMemo(
    () => lines.filter((l) => l.poId === poId),
    [lines, poId]
  );

  const selectedLine = lines.find((l) => l.id === lineId);
  const cons = selectedLine ? consumptionForLine(selectedLine.id) : null;
  const volNum = parseFloat(volume);
  const validVol = !isNaN(volNum) && volNum > 0;

  const projected =
    cons && validVol
      ? {
          newDelivered: cons.totalDelivered + volNum,
          newRemaining: cons.totalOrdered - cons.totalDelivered - volNum,
          newPct:
            cons.totalOrdered === 0
              ? 0
              : ((cons.totalDelivered + volNum) / cons.totalOrdered) * 100,
          overflow: cons.totalDelivered + volNum > cons.totalOrdered,
        }
      : null;

  if (!allowed) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Your role ({role}) cannot log deliveries. Switch to{" "}
        <span className="font-medium">Sales</span> or{" "}
        <span className="font-medium">Owner</span> from the top-right.
      </div>
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!drNumber || !drDate || !lineId || !validVol) {
      setError("Fill in DR #, date, line, and a positive volume.");
      return;
    }
    try {
      const dr = addDR({
        drNumber,
        drDate,
        poLineId: lineId,
        deliveredVolume: volNum,
        driver: driver || undefined,
        truck: truck || undefined,
        notes: notes || undefined,
      });
      router.push(`/pos/${pos.find((p) => p.id === poId)?.id ?? ""}`);
      void dr;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-900">
          ← Back to dashboard
        </Link>
      </div>

      <h1 className="text-2xl font-semibold text-slate-900">
        Log Delivery Receipt
      </h1>

      <form onSubmit={submit} className="space-y-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Customer">
              <select
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  setPoId("");
                  setLineId("");
                }}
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

            <Field label="Purchase Order">
              <select
                value={poId}
                onChange={(e) => {
                  setPoId(e.target.value);
                  setLineId("");
                }}
                disabled={!customerId}
                className="form-select"
              >
                <option value="">
                  {customerId ? "Select PO…" : "Pick a customer first"}
                </option>
                {filteredPOs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.poNumber}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="PO Line (material)" className="col-span-2">
              <select
                value={lineId}
                onChange={(e) => setLineId(e.target.value)}
                disabled={!poId}
                className="form-select"
              >
                <option value="">
                  {poId ? "Select line…" : "Pick a PO first"}
                </option>
                {filteredLines.map((l) => {
                  const lc = consumptionForLine(l.id);
                  return (
                    <option key={l.id} value={l.id}>
                      {l.materialName} — {vol(lc.remaining)} left
                    </option>
                  );
                })}
              </select>
            </Field>
          </div>

          {cons && selectedLine && (
            <div className="rounded-md bg-slate-50 border border-slate-200 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Currently delivered</span>
                <span className="font-medium text-slate-900">
                  {vol(cons.totalDelivered)} of {vol(cons.totalOrdered)}
                </span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-slate-600">Remaining</span>
                <span className="font-medium text-slate-900">
                  {vol(cons.remaining)}
                </span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-slate-600">Unit price (snapshotted)</span>
                <span className="font-medium text-slate-900">
                  {peso(selectedLine.unitPrice)} / {selectedLine.unit}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 grid grid-cols-2 gap-4">
          <Field label="DR Number">
            <input
              value={drNumber}
              onChange={(e) => setDrNumber(e.target.value)}
              placeholder="e.g. DR-100050"
              className="form-input"
            />
          </Field>
          <Field label="DR Date">
            <input
              type="date"
              value={drDate}
              onChange={(e) => setDrDate(e.target.value)}
              className="form-input"
            />
          </Field>
          <Field label="Delivered Volume (cu.m)" className="col-span-2">
            <input
              type="number"
              step="0.001"
              min="0"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              placeholder="0.000"
              className="form-input"
            />
          </Field>
          {projected && (
            <div
              className={`col-span-2 rounded-md p-3 text-sm ${
                projected.overflow
                  ? "bg-red-50 border border-red-200 text-red-800"
                  : "bg-emerald-50 border border-emerald-200 text-emerald-900"
              }`}
            >
              {projected.overflow ? (
                <>
                  <div className="font-semibold">Over-delivery blocked.</div>
                  <div className="mt-1">
                    Only {vol(Math.max(cons!.remaining, 0))} remaining on this
                    line. Reduce the volume to continue.
                  </div>
                </>
              ) : (
                <>
                  After this DR, line will be at{" "}
                  <span className="font-semibold">{pct(projected.newPct)}</span>{" "}
                  consumption, with{" "}
                  <span className="font-semibold">
                    {vol(projected.newRemaining)}
                  </span>{" "}
                  remaining. Line value:{" "}
                  <span className="font-semibold">
                    {peso(volNum * (selectedLine?.unitPrice ?? 0))}
                  </span>
                  .
                </>
              )}
            </div>
          )}

          <Field label="Driver">
            <input
              value={driver}
              onChange={(e) => setDriver(e.target.value)}
              placeholder="optional"
              className="form-input"
            />
          </Field>
          <Field label="Truck">
            <input
              value={truck}
              onChange={(e) => setTruck(e.target.value)}
              placeholder="optional"
              className="form-input"
            />
          </Field>
          <Field label="Notes" className="col-span-2">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="form-input"
              placeholder="optional"
            />
          </Field>
        </div>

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
            disabled={projected?.overflow || !validVol || !lineId}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed"
          >
            Log delivery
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
        .form-select:disabled { background: rgb(248 250 252); color: rgb(148 163 184); }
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
