import type { PrismaClient } from "@prisma/client";
import type {
  AgentDTO,
  AssignmentDecision,
  AssignmentRunSummary,
  EngineAgent,
  EngineRequest,
} from "@/types";
import { compareIds, parseSkills, toAgentDTO } from "./utils";

/** Rule 2: priority asc, createdAt asc, id asc (natural). Returns a new array. */
export function sortRequests<T extends Pick<EngineRequest, "priority" | "createdAt" | "id">>(
  requests: T[],
): T[] {
  return [...requests].sort(
    (a, b) =>
      a.priority - b.priority ||
      a.createdAt.getTime() - b.createdAt.getTime() ||
      compareIds(a.id, b.id),
  );
}

/** Capacity already consumed per agent by requests that have an assignment. */
export function computeUsedCapacity(
  agents: EngineAgent[],
  requests: EngineRequest[],
): Map<string, number> {
  const used = new Map<string, number>(agents.map((a) => [a.id, 0]));
  for (const r of requests) {
    if (r.assignedAgentId && used.has(r.assignedAgentId)) {
      used.set(r.assignedAgentId, used.get(r.assignedAgentId)! + r.effortPoints);
    }
  }
  return used;
}

/**
 * Pure assignment function (no I/O). Considers ONLY unassigned requests and
 * never touches existing assignments. Returns one decision per unassigned request.
 */
export function computeAssignments(
  agents: EngineAgent[],
  requests: EngineRequest[],
): AssignmentDecision[] {
  const remaining = new Map<string, number>();
  const used = computeUsedCapacity(agents, requests);
  for (const a of agents) remaining.set(a.id, a.capacity - (used.get(a.id) ?? 0));

  const agentsById = [...agents].sort((a, b) => compareIds(a.id, b.id));
  const queue = sortRequests(requests.filter((r) => r.assignedAgentId === null));
  const decisions: AssignmentDecision[] = [];

  for (const request of queue) {
    const skilled = agentsById.filter((a) => a.skills.includes(request.skill));
    if (skilled.length === 0) {
      decisions.push({ requestId: request.id, agentId: null, reason: "no_matching_skill" });
      continue;
    }

    const eligible = skilled.filter((a) => remaining.get(a.id)! >= request.effortPoints);
    if (eligible.length === 0) {
      decisions.push({ requestId: request.id, agentId: null, reason: "no_capacity" });
      continue;
    }

    // Most remaining capacity AFTER assignment; ties -> lowest agent ID.
    // `eligible` is already ordered by ID, so a strict ">" keeps the lowest ID on ties.
    let best = eligible[0];
    for (const candidate of eligible.slice(1)) {
      if (remaining.get(candidate.id)! > remaining.get(best.id)!) best = candidate;
    }

    remaining.set(best.id, remaining.get(best.id)! - request.effortPoints);
    decisions.push({ requestId: request.id, agentId: best.id, reason: null });
  }

  return decisions;
}

/** Loads agents with used/remaining capacity computed from persisted assignments. */
export async function getAgentsWithCapacity(
  db: Pick<PrismaClient, "agent" | "request">,
): Promise<AgentDTO[]> {
  const [agents, assigned] = await Promise.all([
    db.agent.findMany({ orderBy: { id: "asc" } }),
    db.request.findMany({
      where: { assignedAgentId: { not: null } },
      select: { assignedAgentId: true, effortPoints: true },
    }),
  ]);
  const used = new Map<string, number>();
  for (const r of assigned) {
    used.set(r.assignedAgentId!, (used.get(r.assignedAgentId!) ?? 0) + r.effortPoints);
  }
  return agents.map((a) => toAgentDTO(a, used.get(a.id) ?? 0));
}

/**
 * Runs the engine against the database inside one transaction, so a failure
 * leaves no partial assignment. Idempotent: a second run finds no new
 * unassigned requests to place and changes nothing.
 */
export async function runAssignment(db: PrismaClient): Promise<AssignmentRunSummary> {
  return db.$transaction(async (tx) => {
    const [agentRows, requestRows] = await Promise.all([
      tx.agent.findMany(),
      tx.request.findMany(),
    ]);

    const agents: EngineAgent[] = agentRows.map((a) => ({
      id: a.id,
      skills: parseSkills(a.skills),
      capacity: a.capacity,
    }));
    const decisions = computeAssignments(agents, requestRows);

    const assignments: AssignmentRunSummary["assignments"] = [];
    const unassigned: AssignmentRunSummary["unassigned"] = [];

    for (const d of decisions) {
      if (d.agentId) {
        // The `assignedAgentId: null` guard makes double-assignment impossible
        // even if two runs overlap.
        const { count } = await tx.request.updateMany({
          where: { id: d.requestId, assignedAgentId: null },
          data: { assignedAgentId: d.agentId, unassignedReason: null },
        });
        if (count === 1) assignments.push({ requestId: d.requestId, agentId: d.agentId });
      } else {
        await tx.request.updateMany({
          where: {
            id: d.requestId,
            assignedAgentId: null,
            // skip no-op writes; the explicit null check matters because SQL's NOT(NULL = x) is never true
            OR: [{ unassignedReason: null }, { unassignedReason: { not: d.reason } }],
          },
          data: { unassignedReason: d.reason },
        });
        unassigned.push({ requestId: d.requestId, reason: d.reason });
      }
    }

    return {
      newlyAssigned: assignments.length,
      assignments,
      unassigned,
      agents: await getAgentsWithCapacity(tx),
    };
  });
}
