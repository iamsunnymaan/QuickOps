import { CheckCircle2, X } from "lucide-react";
import type { AssignmentRunSummary, RequestDTO } from "@/types";
import { REASON_LABEL } from "@/components/requests/reasons";

export function AssignmentResult({
  result,
  requests,
  onClose,
}: {
  result: AssignmentRunSummary;
  requests: RequestDTO[];
  onClose: () => void;
}) {
  const title = (id: string) => requests.find((r) => r.id === id)?.title ?? "";
  return (
    <section aria-label="Last assignment run" className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <h2 className="font-semibold">
            Assignment run complete — {result.newlyAssigned} newly assigned
          </h2>
        </div>
        <button onClick={onClose} aria-label="Dismiss summary" className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
      </div>
      {result.newlyAssigned === 0 && (
        <p className="mt-1 text-sm text-slate-600">Nothing new to assign — existing assignments were left unchanged.</p>
      )}
      {result.unassigned.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-medium text-slate-700">Still unassigned ({result.unassigned.length})</p>
          <ul className="mt-1 space-y-1 text-sm">
            {result.unassigned.map((u) => (
              <li key={u.requestId} className="flex flex-wrap gap-x-2">
                <span className="font-mono text-xs leading-5 text-slate-600">{u.requestId}</span>
                <span>{title(u.requestId)}</span>
                {u.reason && (
                  <span className="text-slate-500">— <code className="text-xs">{u.reason}</code>: {REASON_LABEL[u.reason]}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
