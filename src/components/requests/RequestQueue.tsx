"use client";
import { useMemo, useState } from "react";
import { Inbox, SearchX } from "lucide-react";
import type { RequestDTO } from "@/types";
import { Badge, PriorityBadge, StatusBadge } from "@/components/ui/Badge";
import { REASON_LABEL } from "./reasons";

type PriorityFilter = "all" | "1" | "2" | "3";
type StatusFilter = "all" | "assigned" | "unassigned";

const selectCls = "rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200";

function Reason({ r }: { r: RequestDTO }) {
  if (r.status === "assigned") return <span className="text-slate-400">—</span>;
  if (!r.unassignedReason) return <span className="text-xs text-slate-500">Not evaluated yet — run assignment</span>;
  return (
    <div>
      <Badge tone="amber">{r.unassignedReason}</Badge>
      <p className="mt-0.5 text-xs text-slate-500">{REASON_LABEL[r.unassignedReason]}</p>
    </div>
  );
}

const Agent = ({ r }: { r: RequestDTO }) =>
  r.assignedAgent ? <span className="font-medium">{r.assignedAgent.name} <span className="font-normal text-slate-400">({r.assignedAgent.id})</span></span> : <span className="text-slate-400">—</span>;

export function RequestQueue({ requests }: { requests: RequestDTO[] }) {
  const [priority, setPriority] = useState<PriorityFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");

  const visible = useMemo(
    () =>
      requests.filter(
        (r) =>
          (priority === "all" || r.priority === Number(priority)) &&
          (status === "all" || r.status === status),
      ),
    [requests, priority, status],
  );

  return (
    <section aria-label="Request queue" className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Request queue</h2>
          <p className="text-xs text-slate-500">Showing {visible.length} of {requests.length}</p>
        </div>
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="f-priority">Filter by priority</label>
          <select id="f-priority" className={selectCls} value={priority} onChange={(e) => setPriority(e.target.value as PriorityFilter)}>
            <option value="all">All priorities</option>
            <option value="1">Priority 1</option>
            <option value="2">Priority 2</option>
            <option value="3">Priority 3</option>
          </select>
          <label className="sr-only" htmlFor="f-status">Filter by assignment</label>
          <select id="f-status" className={selectCls} value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
            <option value="all">All requests</option>
            <option value="assigned">Assigned</option>
            <option value="unassigned">Unassigned</option>
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-4 py-14 text-center text-slate-500">
          {requests.length === 0 ? <Inbox className="h-8 w-8" /> : <SearchX className="h-8 w-8" />}
          <p className="font-medium text-slate-700">{requests.length === 0 ? "No requests yet" : "No requests match these filters"}</p>
          <p className="text-sm">{requests.length === 0 ? "Add a request using the form." : "Try changing the priority or assignment filter."}</p>
        </div>
      ) : (
        <>
          {/* Desktop / tablet: table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  {["ID", "Title", "Priority", "Skill", "Effort", "Assigned to", "Status", "Reason"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2.5 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.id}</td>
                    <td className="px-4 py-3 font-medium">{r.title}</td>
                    <td className="px-4 py-3"><PriorityBadge priority={r.priority} /></td>
                    <td className="px-4 py-3"><Badge tone="violet">{r.skill}</Badge></td>
                    <td className="px-4 py-3 tabular-nums">{r.effortPoints}</td>
                    <td className="px-4 py-3"><Agent r={r} /></td>
                    <td className="px-4 py-3"><StatusBadge assigned={r.status === "assigned"} /></td>
                    <td className="px-4 py-3"><Reason r={r} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {visible.map((r) => (
              <li key={r.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{r.title}</p>
                  <span className="font-mono text-xs text-slate-500">{r.id}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <PriorityBadge priority={r.priority} />
                  <Badge tone="violet">{r.skill}</Badge>
                  <Badge tone="slate">{r.effortPoints} pt{r.effortPoints > 1 ? "s" : ""}</Badge>
                  <StatusBadge assigned={r.status === "assigned"} />
                </div>
                <div className="text-sm"><span className="text-slate-500">Assigned to: </span><Agent r={r} /></div>
                {r.status === "unassigned" && <Reason r={r} />}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
