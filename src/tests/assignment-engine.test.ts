import { describe, it, expect } from "vitest";
import { computeAssignments, sortRequests } from "@/lib/assignment-engine";
import { agent, req } from "./helpers";

const byId = (d: ReturnType<typeof computeAssignments>) =>
  Object.fromEntries(d.map((x) => [x.requestId, x]));

describe("assignment engine (pure)", () => {
  it("1. skill mismatch -> no_matching_skill", () => {
    const d = computeAssignments([agent("A1", ["api"], 5)], [req("R1", "security", 1)]);
    expect(d).toEqual([{ requestId: "R1", agentId: null, reason: "no_matching_skill" }]);
  });

  it("2. insufficient capacity -> no_capacity", () => {
    const d = computeAssignments(
      [agent("A1", ["api"], 2), agent("A2", ["api"], 2)],
      [req("R1", "api", 3)],
    );
    expect(d).toEqual([{ requestId: "R1", agentId: null, reason: "no_capacity" }]);
  });

  it("2b. capacity already consumed by existing assignments counts", () => {
    const d = computeAssignments(
      [agent("A1", ["api"], 4)],
      [req("R0", "api", 3, { assignedAgentId: "A1" }), req("R1", "api", 2)],
    );
    expect(d).toEqual([{ requestId: "R1", agentId: null, reason: "no_capacity" }]);
  });

  it("3. picks the agent with most remaining capacity after assignment", () => {
    const d = computeAssignments(
      [agent("A1", ["api"], 3), agent("A2", ["api"], 5)],
      [req("R1", "api", 2)],
    );
    expect(d[0].agentId).toBe("A2");
  });

  it("4. ties go to the lowest agent ID (regardless of input order)", () => {
    const d = computeAssignments(
      [agent("A3", ["api"], 4), agent("A2", ["api"], 4)],
      [req("R1", "api", 2)],
    );
    expect(d[0].agentId).toBe("A2");
  });

  it("6. priority 1 is processed before 2 and 3 (and wins scarce capacity)", () => {
    const requests = [
      req("R1", "api", 2, { priority: 3 }),
      req("R2", "api", 2, { priority: 2 }),
      req("R3", "api", 2, { priority: 1 }),
    ];
    expect(sortRequests(requests).map((r) => r.id)).toEqual(["R3", "R2", "R1"]);
    const d = byId(computeAssignments([agent("A1", ["api"], 2)], requests));
    expect(d.R3.agentId).toBe("A1");
    expect(d.R2.reason).toBe("no_capacity");
    expect(d.R1.reason).toBe("no_capacity");
  });

  it("7. same priority -> older request first", () => {
    const requests = [
      req("R1", "api", 2, { createdAt: new Date("2026-11-10T10:00:00Z") }),
      req("R2", "api", 2, { createdAt: new Date("2026-11-10T09:00:00Z") }),
    ];
    const d = byId(computeAssignments([agent("A1", ["api"], 2)], requests));
    expect(d.R2.agentId).toBe("A1");
    expect(d.R1.reason).toBe("no_capacity");
  });

  it("same priority and time -> lowest request ID first (natural order)", () => {
    const sorted = sortRequests([req("R100", "api", 1), req("R99", "api", 1)]);
    expect(sorted.map((r) => r.id)).toEqual(["R99", "R100"]);
  });

  it("never reassigns requests that already have an agent", () => {
    const d = computeAssignments(
      [agent("A1", ["api"], 5), agent("A2", ["api"], 5)],
      [req("R1", "api", 1, { assignedAgentId: "A1" })],
    );
    expect(d).toEqual([]);
  });

  it("5. idempotent: re-running with applied results yields no decisions", () => {
    const agents = [agent("A1", ["api", "ui"], 4), agent("A2", ["api", "data"], 5)];
    let requests = [req("R1", "api", 3), req("R2", "ui", 2), req("R3", "security", 1)];
    const first = computeAssignments(agents, requests);
    requests = requests.map((r) => {
      const d = first.find((x) => x.requestId === r.id)!;
      return { ...r, assignedAgentId: d.agentId };
    });
    const assignedBefore = requests.filter((r) => r.assignedAgentId).length;
    const second = computeAssignments(
      agents,
      requests.filter((r) => r.assignedAgentId !== null || r.id === "R3"),
    );
    // only the still-unassigned R3 is re-evaluated, with the same reason
    expect(second).toEqual([{ requestId: "R3", agentId: null, reason: "no_matching_skill" }]);
    expect(assignedBefore).toBe(2);
  });
});
