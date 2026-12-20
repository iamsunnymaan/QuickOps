export const SKILLS = ["api", "ui", "data", "security"] as const;
export type Skill = (typeof SKILLS)[number];

export const PRIORITIES = [1, 2, 3] as const;
export type Priority = (typeof PRIORITIES)[number];

export const UNASSIGNED_REASONS = ["no_matching_skill", "no_capacity"] as const;
export type UnassignedReason = (typeof UNASSIGNED_REASONS)[number];

/** Minimal agent shape consumed by the assignment engine. */
export interface EngineAgent {
  id: string;
  skills: string[];
  capacity: number;
}

/** Minimal request shape consumed by the assignment engine. */
export interface EngineRequest {
  id: string;
  priority: number;
  createdAt: Date;
  skill: string;
  effortPoints: number;
  assignedAgentId: string | null;
}

export type AssignmentDecision =
  | { requestId: string; agentId: string; reason: null }
  | { requestId: string; agentId: null; reason: UnassignedReason };

export interface AgentDTO {
  id: string;
  name: string;
  skills: string[];
  capacity: number;
  usedCapacity: number;
  remainingCapacity: number;
}

export interface RequestDTO {
  id: string;
  title: string;
  priority: number;
  skill: Skill;
  effortPoints: number;
  createdAt: string; // ISO-8601 UTC
  status: "assigned" | "unassigned";
  assignedAgent: { id: string; name: string } | null;
  unassignedReason: UnassignedReason | null;
}

export interface AssignmentRunSummary {
  newlyAssigned: number;
  assignments: { requestId: string; agentId: string }[];
  unassigned: { requestId: string; reason: UnassignedReason | null }[];
  agents: AgentDTO[];
}

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: Record<string, string> };
}
