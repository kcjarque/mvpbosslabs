"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { ConsumptionGauge } from "@/components/ConsumptionGauge";
import { AlertsBanner } from "@/components/AlertsBanner";
import { fmtDate, peso, pct } from "@/lib/format";

export default function Dashboard() {
  const { pos, lines, customerById, linesForPO, consumptionForLine } = useStore();

  const enriched = pos
    .filter((po) => po.status !== "closed")
    .map((po) => {
      const poLines = linesForPO(po.id);
      const cons = poLines.map((l) => consumptionForLine(l.id));
      const maxPct = cons.length
        ? Math.max(...cons.map((c) => c.consumptionPercent))
        : 0;
      const anyAlert = cons.some((c) => c.isOverThreshold);
      const totalValue = poLines.reduce(
        (s, l) => s + l.totalOrderedVolume * l.unitPrice,
        0
      );
      return { po, lines: poLines, cons, maxPct, anyAlert, totalValue };
    })
    .sort((a, b) => b.maxPct - a.maxPct);

  const totalActive = enriched.length;
  const overThresholdCount = enriched.filter((e) => e.anyAlert).length;
  const totalLines = lines.length;

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Active Purchase Orders
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Sorted by consumption — POs nearing depletion surface first.
          </p>
        </div>
        <div className="flex gap-3">
          <Stat label="Active POs" value={totalActive} />
          <Stat label="PO lines" value={totalLines} />
          <Stat
            label="Over threshold"
            value={overThresholdCount}
            tone={overThresholdCount > 0 ? "warn" : "default"}
          />
        </div>
      </header>

      <AlertsBanner />

      {enriched.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No active purchase orders.
        </div>
      ) : (
        <div className="grid gap-4">
          {enriched.map(({ po, lines: poLines, cons, totalValue }) => {
            const customer = customerById(po.customerId);
            return (
              <Link
                key={po.id}
                href={`/pos/${po.id}`}
                className="block rounded-lg border border-slate-200 bg-white p-5 hover:border-slate-300 hover:shadow-sm transition"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-wide text-slate-500">
                      {customer?.name}
                    </div>
                    <div className="mt-0.5 text-lg font-semibold text-slate-900">
                      PO {po.poNumber}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Received {fmtDate(po.dateReceived)} · {poLines.length}{" "}
                      line{poLines.length === 1 ? "" : "s"} · order value{" "}
                      {peso(totalValue)}
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-xs font-medium border border-emerald-200">
                    {po.status}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {poLines.map((line, i) => {
                    const c = cons[i];
                    return (
                      <div key={line.id}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-slate-800">
                            {line.materialName}
                          </span>
                          <span className="text-xs text-slate-500">
                            unit price {peso(line.unitPrice)} ·
                            <span
                              className={`ml-2 font-medium ${
                                c.isOverThreshold
                                  ? "text-red-600"
                                  : c.consumptionPercent >=
                                    line.consumptionThresholdPercent - 10
                                  ? "text-amber-600"
                                  : "text-emerald-600"
                              }`}
                            >
                              {pct(c.consumptionPercent)}
                            </span>
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <ConsumptionGauge
                            delivered={c.totalDelivered}
                            ordered={c.totalOrdered}
                            thresholdPercent={c.thresholdPercent}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "warn";
}) {
  return (
    <div
      className={`rounded-md border px-3 py-2 ${
        tone === "warn"
          ? "border-red-200 bg-red-50"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="text-xs text-slate-500">{label}</div>
      <div
        className={`text-xl font-semibold ${
          tone === "warn" ? "text-red-700" : "text-slate-900"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
