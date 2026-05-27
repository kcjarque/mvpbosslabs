"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { ConsumptionGauge } from "@/components/ConsumptionGauge";
import { PODocumentPicker } from "@/components/PODocumentPicker";
import { fmtDate, peso, pct, vol } from "@/lib/format";

export default function PODetailPage() {
  const params = useParams<{ id: string }>();
  const {
    role,
    poById,
    customerById,
    linesForPO,
    consumptionForLine,
    drsForLine,
    drValue,
    invoiceById,
    setPODocument,
  } = useStore();

  const po = poById(params.id);
  if (!po) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        PO not found.{" "}
        <Link href="/" className="text-slate-900 underline">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const customer = customerById(po.customerId);
  const lines = linesForPO(po.id);
  const canEdit = role === "owner" || role === "sales";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/"
          className="text-sm text-slate-500 hover:text-slate-900"
        >
          ← Back to dashboard
        </Link>
      </div>

      <header className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">
              {customer?.name}
            </div>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">
              PO {po.poNumber}
            </h1>
            <div className="text-sm text-slate-600 mt-1">
              Received {fmtDate(po.dateReceived)}
              {po.notes ? <> · {po.notes}</> : null}
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-medium border border-emerald-200">
            {po.status}
          </span>
        </div>

        {canEdit ? (
          <div className="border-t border-slate-100 pt-4">
            <PODocumentPicker
              value={po.document}
              onChange={(next) => setPODocument(po.id, next)}
              label="PO Document"
            />
          </div>
        ) : po.document ? (
          <div className="border-t border-slate-100 pt-4">
            <div className="text-xs font-medium text-slate-600 mb-1">
              PO Document
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 truncate">
                  {po.document.filename}
                </div>
                <div className="text-xs text-slate-500">
                  {po.document.mimeType}
                </div>
              </div>
              <a
                href={po.document.dataUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white"
              >
                Open
              </a>
            </div>
          </div>
        ) : null}
      </header>

      <div className="space-y-5">
        {lines.map((line) => {
          const c = consumptionForLine(line.id);
          const drs = drsForLine(line.id).sort((a, b) =>
            a.drDate.localeCompare(b.drDate)
          );
          return (
            <section
              key={line.id}
              className="rounded-lg border border-slate-200 bg-white p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {line.materialName}
                  </h2>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Ordered {vol(line.totalOrderedVolume)} @{" "}
                    {peso(line.unitPrice)} / {line.unit} · threshold{" "}
                    {line.consumptionThresholdPercent}%
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className={`text-2xl font-semibold ${
                      c.isOverThreshold ? "text-red-600" : "text-slate-900"
                    }`}
                  >
                    {pct(c.consumptionPercent)}
                  </div>
                  <div className="text-xs text-slate-500">
                    {vol(c.remaining)} left
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <ConsumptionGauge
                  delivered={c.totalDelivered}
                  ordered={c.totalOrdered}
                  thresholdPercent={c.thresholdPercent}
                />
              </div>

              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Delivery Receipts ({drs.length})
                </div>
                {drs.length === 0 ? (
                  <div className="rounded-md border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                    No deliveries logged against this line yet.
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-md border border-slate-200">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-3 py-2 text-left font-medium">DR #</th>
                          <th className="px-3 py-2 text-left font-medium">Date</th>
                          <th className="px-3 py-2 text-right font-medium">Volume</th>
                          <th className="px-3 py-2 text-right font-medium">Value</th>
                          <th className="px-3 py-2 text-left font-medium">Driver</th>
                          <th className="px-3 py-2 text-left font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {drs.map((dr) => {
                          const inv = dr.invoiceId
                            ? invoiceById(dr.invoiceId)
                            : null;
                          return (
                            <tr key={dr.id}>
                              <td className="px-3 py-2 font-medium text-slate-900">
                                {dr.drNumber}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {fmtDate(dr.drDate)}
                              </td>
                              <td className="px-3 py-2 text-right text-slate-900">
                                {vol(dr.deliveredVolume)}
                              </td>
                              <td className="px-3 py-2 text-right text-slate-900">
                                {peso(drValue(dr))}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {dr.driver ?? "—"}
                              </td>
                              <td className="px-3 py-2">
                                {dr.status === "invoiced" ? (
                                  <span className="text-xs rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
                                    invoiced
                                    {inv ? ` · ${inv.invoiceNumber}` : ""}
                                  </span>
                                ) : (
                                  <span className="text-xs rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5">
                                    delivered
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
