import { pct, vol } from "@/lib/format";

type Props = {
  delivered: number;
  ordered: number;
  thresholdPercent: number;
  showLabels?: boolean;
};

export function ConsumptionGauge({
  delivered,
  ordered,
  thresholdPercent,
  showLabels = true,
}: Props) {
  const consumed = ordered === 0 ? 0 : (delivered / ordered) * 100;
  const clamped = Math.min(100, Math.max(0, consumed));
  const remaining = Math.max(ordered - delivered, 0);

  let barClass = "bg-emerald-500";
  if (consumed >= thresholdPercent) barClass = "bg-red-500";
  else if (consumed >= thresholdPercent - 10) barClass = "bg-amber-500";

  return (
    <div>
      <div className="relative h-3 w-full rounded-full bg-slate-200 overflow-hidden">
        <div
          className={`h-full ${barClass} transition-all`}
          style={{ width: `${clamped}%` }}
        />
        <div
          className="absolute top-0 h-3 w-px bg-slate-700/70"
          style={{ left: `${thresholdPercent}%` }}
          title={`Threshold ${thresholdPercent}%`}
        />
      </div>
      {showLabels && (
        <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
          <span>
            {vol(delivered)} <span className="text-slate-400">of</span>{" "}
            {vol(ordered)}
          </span>
          <span className="font-medium text-slate-800">
            {pct(consumed)} consumed · {vol(remaining)} left
          </span>
        </div>
      )}
    </div>
  );
}
