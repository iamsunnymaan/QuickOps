import type { Agent, Request as DbRequest } from "@prisma/client";
import type { AgentDTO, RequestDTO, Skill, UnassignedReason } from "@/types";

export const parseSkills = (skills: string): string[] =>
  skills.split(",").map((s) => s.trim()).filter(Boolean);

/** Natural ID comparison so R99 < R100 (plain string compare would get this wrong). */
export const compareIds = (a: string, b: string): number =>
  a.localeCompare(b, "en", { numeric: true });

export function toAgentDTO(agent: Agent, usedCapacity: number): AgentDTO {
  return {
    id: agent.id,
    name: agent.name,
    skills: parseSkills(agent.skills),
    capacity: agent.capacity,
    usedCapacity,
    remainingCapacity: agent.capacity - usedCapacity,
  };
}

export function toRequestDTO(
  request: DbRequest & { assignedAgent: Pick<Agent, "id" | "name"> | null },
): RequestDTO {
  return {
    id: request.id,
    title: request.title,
    priority: request.priority,
    skill: request.skill as Skill,
    effortPoints: request.effortPoints,
    createdAt: request.createdAt.toISOString(),
    status: request.assignedAgentId ? "assigned" : "unassigned",
    assignedAgent: request.assignedAgent
      ? { id: request.assignedAgent.id, name: request.assignedAgent.name }
      : null,
    unassignedReason: request.assignedAgentId
      ? null
      : (request.unassignedReason as UnassignedReason | null),
  };
}
