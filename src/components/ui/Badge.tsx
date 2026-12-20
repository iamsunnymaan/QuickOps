const TONES = {
  red: "bg-red-50 text-red-700 ring-red-600/20",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/20",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  slate: "bg-slate-100 text-slate-700 ring-slate-500/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
};

export function Badge({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: number }) {
  if (priority === 1) return <Badge tone="red">P1 · High</Badge>;
  if (priority === 2) return <Badge tone="amber">P2 · Medium</Badge>;
  return <Badge tone="blue">P3 · Low</Badge>;
}

export function StatusBadge({ assigned }: { assigned: boolean }) {
  return assigned ? <Badge tone="green">Assigned</Badge> : <Badge tone="slate">Unassigned</Badge>;
}
