import type { UnassignedReason } from "@/types";

export const REASON_LABEL: Record<UnassignedReason, string> = {
  no_matching_skill: "No agent has this skill",
  no_capacity: "Matching agents are out of capacity",
};
