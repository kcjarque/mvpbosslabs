"use client";

import { useStore } from "@/lib/store";
import { pct } from "@/lib/format";

export function AlertsBanner() {
  const { lines, consumptionForLine, customerOfLine, poById, acknowledgeAlert } =
    useStore();

  const alerts = lines
    .map((l) => ({ line: l, c: consumptionForLine(l.id) }))
    .filter((x) => x.c.isOverThreshold && !x.line.alertedAt);

  if (alerts.length === 0) return null;

  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-red-800">
          <span className="text-lg">⚠</span>
          <span className="font-semibold">
            {alerts.length} threshold alert{alerts.length === 1 ? "" : "s"}
          </span>
        </div>
        <span className="text-xs text-red-700">
          Would send email + SMS in production
        </span>
      </div>
      <ul className="mt-3 space-y-2">
        {alerts.map(({ line, c }) => {
          const po = poById(line.poId);
          const customer = customerOfLine(line.id);
          return (
            <li
              key={line.id}
              className="flex items-center justify-between rounded-md bg-white px-3 py-2 text-sm"
            >
              <div>
                <div className="font-medium text-slate-900">
                  {customer?.name} · PO {po?.poNumber}
                </div>
                <div className="text-slate-600 text-xs mt-0.5">
                  {line.materialName} — {pct(c.consumptionPercent)} consumed
                  (threshold {c.thresholdPercent}%)
                </div>
              </div>
              <button
                onClick={() => acknowledgeAlert(line.id)}
                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Acknowledge
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
