"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Play, RefreshCw } from "lucide-react";
import { api } from "@/lib/client-api";
import type { AgentDTO, AssignmentRunSummary, RequestDTO } from "@/types";
import { SummaryCards } from "./SummaryCards";
import { AssignmentResult } from "./AssignmentResult";
import { AgentCapacity } from "@/components/agents/AgentCapacity";
import { RequestQueue } from "@/components/requests/RequestQueue";
import { RequestForm } from "@/components/requests/RequestForm";
import { Toasts, type ToastMessage } from "@/components/ui/Toasts";

export function Dashboard() {
  const [agents, setAgents] = useState<AgentDTO[]>([]);
  const [requests, setRequests] = useState<RequestDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [lastRun, setLastRun] = useState<AssignmentRunSummary | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastId = useRef(0);
  const runningRef = useRef(false);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const notify = useCallback((kind: ToastMessage["kind"], text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => dismiss(id), 5000);
  }, [dismiss]);

  const refresh = useCallback(async () => {
    try {
      const [a, r] = await Promise.all([api.agents(), api.requests()]);
      setAgents(a);
      setRequests(r);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  async function runAssignment() {
    if (runningRef.current) return; // guards against double clicks before state re-renders
    runningRef.current = true;
    setRunning(true);
    try {
      const result = await api.runAssignment();
      setLastRun(result);
      await refresh();
      notify(
        "success",
        result.newlyAssigned === 0
          ? "Nothing new to assign. Existing assignments are unchanged."
          : `${result.newlyAssigned} request${result.newlyAssigned > 1 ? "s" : ""} assigned.`,
      );
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Assignment failed");
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Toasts toasts={toasts} dismiss={dismiss} />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">QuickOps</p>
            <h1 className="text-xl font-semibold tracking-tight">Ops Queue</h1>
          </div>
          <button
            onClick={runAssignment}
            disabled={running || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {running ? "Running…" : "Run Assignment"}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {loadError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <span>{loadError}</span>
            <button onClick={refresh} className="inline-flex items-center gap-1 font-medium underline"><RefreshCw className="h-3.5 w-3.5" />Retry</button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />Loading queue…</div>
        ) : (
          <>
            <SummaryCards requests={requests} agents={agents} />
            {lastRun && <AssignmentResult result={lastRun} requests={requests} onClose={() => setLastRun(null)} />}
            <AgentCapacity agents={agents} />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="order-2 min-w-0 lg:order-1"><RequestQueue requests={requests} /></div>
              <div className="order-1 lg:order-2">
                <RequestForm
                  onError={(m) => notify("error", m)}
                  onCreated={async (id) => { await refresh(); notify("success", `Request ${id} created (unassigned).`); }}
                />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
