"use client";
import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { ApiError, api } from "@/lib/client-api";
import { validateCreateRequest } from "@/lib/validation";
import { PRIORITIES, SKILLS } from "@/types";

const inputCls = (err?: string) =>
  `mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 ${
    err ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:border-slate-500 focus:ring-slate-200"
  }`;

const PRIORITY_LABEL: Record<number, string> = { 1: "1 · High", 2: "2 · Medium", 3: "3 · Low" };

export function RequestForm({ onCreated, onError }: { onCreated: (id: string) => void; onError: (msg: string) => void }) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("2");
  const [skill, setSkill] = useState("api");
  const [effort, setEffort] = useState("1");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const body = { title, priority: Number(priority), skill, effortPoints: Number(effort) };

    // Same rules as the server, for instant feedback. The server remains the authority.
    const local = validateCreateRequest(body);
    if (!local.ok) return setErrors(local.fields);

    setErrors({});
    setSubmitting(true);
    try {
      const created = await api.createRequest(body);
      setTitle("");
      onCreated(created.id);
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields);
      else onError(err instanceof Error ? err.message : "Could not create the request");
    } finally {
      setSubmitting(false);
    }
  }

  const Err = ({ name }: { name: string }) =>
    errors[name] ? <p className="mt-1 text-xs text-red-600" role="alert">{errors[name]}</p> : null;

  return (
    <form onSubmit={submit} noValidate className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" aria-label="Create request">
      <h2 className="text-base font-semibold">New request</h2>
      <p className="mb-3 text-xs text-slate-500">New requests start unassigned until you run assignment.</p>
      <div className="space-y-3">
        <div>
          <label htmlFor="title" className="text-sm font-medium text-slate-700">Title</label>
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200}
            placeholder="e.g. Checkout page returns 500" className={inputCls(errors.title)} aria-invalid={!!errors.title} />
          <Err name="title" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="priority" className="text-sm font-medium text-slate-700">Priority</label>
            <select id="priority" value={priority} onChange={(e) => setPriority(e.target.value)} className={inputCls(errors.priority)}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
            </select>
            <Err name="priority" />
          </div>
          <div>
            <label htmlFor="skill" className="text-sm font-medium text-slate-700">Skill</label>
            <select id="skill" value={skill} onChange={(e) => setSkill(e.target.value)} className={inputCls(errors.skill)}>
              {SKILLS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <Err name="skill" />
          </div>
          <div>
            <label htmlFor="effort" className="text-sm font-medium text-slate-700">Effort</label>
            <select id="effort" value={effort} onChange={(e) => setEffort(e.target.value)} className={inputCls(errors.effortPoints)}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} pt{n > 1 ? "s" : ""}</option>)}
            </select>
            <Err name="effortPoints" />
          </div>
        </div>
        <Err name="body" />
        <button type="submit" disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {submitting ? "Adding…" : "Add request"}
        </button>
      </div>
    </form>
  );
}
