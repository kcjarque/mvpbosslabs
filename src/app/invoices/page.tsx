"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { fmtDate, peso, vol } from "@/lib/format";

function InvoicesInner() {
  const params = useSearchParams();
  const focus = params.get("focus");
  const {
    role,
    invoices,
    customerById,
    drsForInvoice,
    invoiceTotal,
    lineById,
    poById,
    drValue,
    markInvoicePaid,
    unlinkDRsFromInvoice,
  } = useStore();

  const [expanded, setExpanded] = useState<string | null>(focus);

  const sorted = [...invoices].sort((a, b) =>
    b.invoiceDate.localeCompare(a.invoiceDate)
  );

  const canManage = role === "owner" || role === "ar";

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Invoices</h1>
          <p className="text-sm text-slate-600 mt-1">
            {sorted.length} total · {sorted.filter((i) => i.status === "issued").length} issued · {sorted.filter((i) => i.status === "paid").length} paid
          </p>
        </div>
        {canManage && (
          <Link
            href="/invoices/new"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + New invoice
          </Link>
        )}
      </div>

      <div className="space-y-3">
        {sorted.map((inv) => {
          const customer = customerById(inv.customerId);
          const drs = drsForInvoice(inv.id);
          const total = invoiceTotal(inv.id);
          const isOpen = expanded === inv.id;
          return (
            <div
              key={inv.id}
              className={`rounded-lg border bg-white ${
                focus === inv.id
                  ? "border-emerald-300 ring-2 ring-emerald-100"
                  : "border-slate-200"
              }`}
            >
              <button
                onClick={() => setExpanded(isOpen ? null : inv.id)}
                className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50"
              >
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">
                    {customer?.name}
                  </div>
                  <div className="text-base font-semibold text-slate-900 mt-0.5">
                    {inv.invoiceNumber}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Issued {fmtDate(inv.invoiceDate)} · {drs.length} DR
                    {drs.length === 1 ? "" : "s"}
                    {inv.status === "paid" && inv.paidDate ? (
                      <> · paid {fmtDate(inv.paidDate)}</>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-lg font-semibold text-slate-900">
                      {peso(total)}
                    </div>
                    <div className="text-xs">
                      <span
                        className={`rounded-full px-2 py-0.5 ${
                          inv.status === "paid"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                  </div>
                  <span className="text-slate-400 text-xl">{isOpen ? "−" : "+"}</span>
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-slate-200 p-5 space-y-4">
                  <table className="w-full text-sm">
                    <thead className="text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">DR #</th>
                        <th className="px-3 py-2 text-left font-medium">Date</th>
                        <th className="px-3 py-2 text-left font-medium">PO / Material</th>
                        <th className="px-3 py-2 text-right font-medium">Volume</th>
                        <th className="px-3 py-2 text-right font-medium">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {drs.map((dr) => {
                        const line = lineById(dr.poLineId);
                        const po = line ? poById(line.poId) : undefined;
                        return (
                          <tr key={dr.id}>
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
                    <tfoot>
                      <tr>
                        <td colSpan={4} className="px-3 py-3 text-right text-sm text-slate-600">
                          Invoice total
                        </td>
                        <td className="px-3 py-3 text-right text-base font-semibold text-slate-900">
                          {peso(total)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>

                  {canManage && (
                    <div className="flex items-center justify-end gap-2 pt-2">
                      {inv.status === "issued" && (
                        <button
                          onClick={() => markInvoicePaid(inv.id)}
                          className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
                        >
                          Mark paid
                        </button>
                      )}
                      {role === "owner" && (
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                `Void invoice ${inv.invoiceNumber}? DRs will return to the uninvoiced pool.`
                              )
                            ) {
                              unlinkDRsFromInvoice(inv.id);
                              setExpanded(null);
                            }
                          }}
                          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Void invoice
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {sorted.length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No invoices yet.
          </div>
        )}
      </div>
    </div>
  );
}

export default function InvoicesPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Loading…</div>}>
      <InvoicesInner />
    </Suspense>
  );
}
