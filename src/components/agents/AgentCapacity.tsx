import type { AgentDTO } from "@/types";
import { Badge } from "@/components/ui/Badge";

function barColor(pct: number) {
  if (pct >= 100) return "bg-rose-500";
  if (pct >= 75) return "bg-amber-500";
  return "bg-emerald-500";
}

export function AgentCapacity({ agents }: { agents: AgentDTO[] }) {
  return (
    <section aria-label="Agent capacity">
      <h2 className="mb-3 text-base font-semibold">Agent capacity</h2>
      <div className="grid gap-3 sm:grid-cols-3 lg:gap-4">
        {agents.map((a) => {
          const pct = a.capacity ? Math.round((a.usedCapacity / a.capacity) * 100) : 0;
          return (
            <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                    {a.name[0]}
                  </span>
                  <div>
                    <p className="font-medium leading-tight">{a.name}</p>
                    <p className="text-xs text-slate-500">{a.id}</p>
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-1">
                  {a.skills.map((s) => <Badge key={s} tone="violet">{s}</Badge>)}
                </div>
              </div>
              <div
                className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={a.usedCapacity}
                aria-valuemin={0}
                aria-valuemax={a.capacity}
                aria-label={`${a.name} capacity used`}
              >
                <div className={`h-full rounded-full transition-all duration-500 ${barColor(pct)}`} style={{ width: `${pct}%` }} />
              </div>
              <dl className="mt-3 grid grid-cols-3 text-center text-xs">
                <div><dt className="text-slate-500">Total</dt><dd className="text-base font-semibold">{a.capacity}</dd></div>
                <div><dt className="text-slate-500">Used</dt><dd className="text-base font-semibold">{a.usedCapacity}</dd></div>
                <div><dt className="text-slate-500">Remaining</dt><dd className="text-base font-semibold">{a.remainingCapacity}</dd></div>
              </dl>
            </div>
          );
        })}
      </div>
    </section>
  );
}
