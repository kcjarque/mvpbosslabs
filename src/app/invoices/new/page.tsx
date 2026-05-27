"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { fmtDate, peso, vol } from "@/lib/format";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function nextInvoiceNumber() {
  const d = new Date();
  return `SI-${d.getFullYear()}${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(d.getDate()).padStart(2, "0")}`;
}

export default function NewInvoicePage() {
  const router = useRouter();
  const {
    role,
    customers,
    uninvoicedDRsForCustomer,
    lineById,
    poById,
    drValue,
    createInvoice,
  } = useStore();

  const [customerId, setCustomerId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState(nextInvoiceNumber());
  const [invoiceDate, setInvoiceDate] = useState(todayISO());
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const allowed = role === "owner" || role === "ar";

  const candidateDRs = useMemo(
    () => (customerId ? uninvoicedDRsForCustomer(customerId) : []),
    [customerId, uninvoicedDRsForCustomer]
  );

  const total = candidateDRs
    .filter((d) => selected[d.id])
    .reduce((s, d) => s + drValue(d), 0);
  const selectedCount = candidateDRs.filter((d) => selected[d.id]).length;

  if (!allowed) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Your role ({role}) cannot build invoices. Switch to{" "}
        <span className="font-medium">Accounts Receivable</span> or{" "}
        <span className="font-medium">Owner</span> from the top-right.
      </div>
    );
  }

  function toggleAll() {
    if (selectedCount === candidateDRs.length) {
      setSelected({});
    } else {
      const next: Record<string, boolean> = {};
      for (const d of candidateDRs) next[d.id] = true;
      setSelected(next);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!customerId) return setError("Pick a customer.");
    if (!invoiceNumber || !invoiceDate)
      return setError("Invoice number and date are required.");
    const drIds = Object.entries(selected)
      .filter(([, on]) => on)
      .map(([id]) => id);
    if (drIds.length === 0)
      return setError("Pick at least one delivery receipt.");
    try {
      const inv = createInvoice({
        customerId,
        invoiceNumber,
        invoiceDate,
        drIds,
      });
      router.push(`/invoices?focus=${inv.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Link href="/invoices" className="text-sm text-slate-500 hover:text-slate-900">
          ← Back to invoices
        </Link>
      </div>
      <h1 className="text-2xl font-semibold text-slate-900">Build Invoice</h1>

      <form onSubmit={submit} className="space-y-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6 grid grid-cols-3 gap-4">
          <Field label="Customer">
            <select
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setSelected({});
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
          <Field label="Invoice #">
            <input
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="form-input"
            />
          </Field>
          <Field label="Invoice Date">
            <input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="form-input"
            />
          </Field>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Delivered, not-yet-invoiced
              {customerId ? ` (${candidateDRs.length})` : ""}
            </h2>
            {candidateDRs.length > 0 && (
              <button
                type="button"
                onClick={toggleAll}
                className="text-xs text-slate-600 hover:text-slate-900 underline-offset-2 hover:underline"
              >
                {selectedCount === candidateDRs.length
                  ? "Deselect all"
                  : "Select all"}
              </button>
            )}
          </div>
          {!customerId ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              Pick a customer to load their uninvoiced deliveries.
            </div>
          ) : candidateDRs.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              No delivered, uninvoiced DRs for this customer.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2 text-left font-medium w-10"></th>
                  <th className="px-3 py-2 text-left font-medium">DR #</th>
                  <th className="px-3 py-2 text-left font-medium">Date</th>
                  <th className="px-3 py-2 text-left font-medium">PO / Material</th>
                  <th className="px-3 py-2 text-right font-medium">Volume</th>
                  <th className="px-3 py-2 text-right font-medium">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidateDRs.map((dr) => {
                  const line = lineById(dr.poLineId);
                  const po = line ? poById(line.poId) : undefined;
                  const checked = !!selected[dr.id];
                  return (
                    <tr
                      key={dr.id}
                      className={checked ? "bg-slate-50" : ""}
                      onClick={() =>
                        setSelected((s) => ({ ...s, [dr.id]: !s[dr.id] }))
                      }
                      style={{ cursor: "pointer" }}
                    >
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelected((s) => ({ ...s, [dr.id]: !s[dr.id] }))
                          }
                          onClick={(e) => e.stopPropagation()}
                          className="h-4 w-4"
                        />
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        {dr.drNumber}
                      </td>
                      <td className="px-3 py-2 text-slate-600">
                        {fmtDate(dr.drDate)}
                      </td>
                      <td className="px-3 py-2">
                        <div className="text-slate-900">
                          {po ? `PO ${po.poNumber}` : "—"}
                        </div>
                        <div className="text-xs text-slate-500">
                          {line?.materialName}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right text-slate-900">
                        {vol(dr.deliveredVolume)}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-900">
                        {peso(drValue(dr))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50">
                <tr>
                  <td colSpan={4} className="px-3 py-3 text-right text-sm text-slate-600">
                    Invoice total ({selectedCount} DR{selectedCount === 1 ? "" : "s"})
                  </td>
                  <td colSpan={2} className="px-3 py-3 text-right text-base font-semibold text-slate-900">
                    {peso(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        {error && (
          <div className="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <Link
            href="/invoices"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={selectedCount === 0 || !customerId}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed"
          >
            Issue invoice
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
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </span>
      {children}
    </label>
  );
}
