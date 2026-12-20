import { CheckCircle2, Gauge, Inbox, ListTodo } from "lucide-react";
import type { AgentDTO, RequestDTO } from "@/types";

export function SummaryCards({ requests, agents }: { requests: RequestDTO[]; agents: AgentDTO[] }) {
  const assigned = requests.filter((r) => r.status === "assigned").length;
  const totalCapacity = agents.reduce((s, a) => s + a.capacity, 0);
  const used = agents.reduce((s, a) => s + a.usedCapacity, 0);
  const pct = totalCapacity ? Math.round((used / totalCapacity) * 100) : 0;

  const cards = [
    { label: "Total requests", value: requests.length, icon: Inbox, tint: "bg-slate-100 text-slate-600" },
    { label: "Assigned", value: assigned, icon: CheckCircle2, tint: "bg-emerald-50 text-emerald-600" },
    { label: "Unassigned", value: requests.length - assigned, icon: ListTodo, tint: "bg-amber-50 text-amber-600" },
    {
      label: "Capacity used",
      value: `${pct}%`,
      sub: `${used} of ${totalCapacity} points · ${totalCapacity - used} free`,
      icon: Gauge,
      tint: "bg-sky-50 text-sky-600",
    },
  ];

  return (
    <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {cards.map(({ label, value, sub, icon: Icon, tint }) => (
        <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">{label}</p>
            <span className={`rounded-lg p-2 ${tint}`}><Icon className="h-4 w-4" /></span>
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
        </div>
      ))}
    </section>
  );
}
