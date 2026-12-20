import type { AgentDTO, AssignmentRunSummary, RequestDTO } from "@/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", ...init });
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON body */
  }
  if (!res.ok) {
    throw new ApiError(json?.error?.message ?? `Request failed (${res.status})`, res.status, json?.error?.fields);
  }
  return json.data as T;
}

export const api = {
  agents: () => call<AgentDTO[]>("/api/agents"),
  requests: () => call<RequestDTO[]>("/api/requests"),
  createRequest: (body: unknown) =>
    call<RequestDTO>("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  runAssignment: () => call<AssignmentRunSummary>("/api/assignments/run", { method: "POST" }),
};
