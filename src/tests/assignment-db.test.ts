import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { seedData, useTestDatabase } from "./helpers";

let prisma: PrismaClient;
let runAssignment: typeof import("@/lib/assignment-engine").runAssignment;
let createRequest: typeof import("@/lib/requests-service").createRequest;
let dbFile: string;

beforeAll(async () => {
  dbFile = useTestDatabase("test-engine");
  const { PrismaClient } = await import("@prisma/client");
  prisma = new PrismaClient();
  ({ runAssignment } = await import("@/lib/assignment-engine"));
  ({ createRequest } = await import("@/lib/requests-service"));
  const { agents, requests } = seedData();
  await prisma.agent.createMany({ data: agents });
  await prisma.request.createMany({ data: requests });
});

afterAll(async () => {
  await prisma.$disconnect();
});

const snapshot = async () =>
  (await prisma.request.findMany({ orderBy: { id: "asc" } })).map((r) => [
    r.id,
    r.assignedAgentId,
    r.unassignedReason,
  ]);

describe("runAssignment against SQLite with the supplied seed data", () => {
  it("reproduces the expected assignment result", async () => {
    const summary = await runAssignment(prisma);
    expect(summary.newlyAssigned).toBe(6);
    expect(await snapshot()).toEqual([
      ["R101", "A2", null],
      ["R102", "A1", null],
      ["R103", "A3", null],
      ["R104", "A2", null],
      ["R105", null, "no_matching_skill"],
      ["R106", null, "no_capacity"],
      ["R107", "A1", null],
      ["R108", null, "no_capacity"],
      ["R109", "A2", null],
    ]);
    expect(summary.agents.map((a) => [a.id, a.usedCapacity, a.remainingCapacity])).toEqual([
      ["A1", 4, 0],
      ["A2", 5, 0],
      ["A3", 2, 1],
    ]);
    expect(summary.unassigned.map((u) => u.requestId).sort()).toEqual(["R105", "R106", "R108"]);
  });

  it("is idempotent: a second and third run change nothing", async () => {
    const before = await snapshot();
    for (let i = 0; i < 2; i++) {
      const summary = await runAssignment(prisma);
      expect(summary.newlyAssigned).toBe(0);
      expect(summary.assignments).toEqual([]);
      expect(summary.agents.map((a) => a.usedCapacity)).toEqual([4, 5, 2]);
    }
    expect(await snapshot()).toEqual(before);
  });

  it("only considers newly created requests on later runs", async () => {
    const before = await snapshot();
    const created = await createRequest(prisma, {
      title: "Security audit follow-up",
      priority: 1,
      skill: "security",
      effortPoints: 1,
    });
    expect(created.id).toBe("R110");
    expect(created.assignedAgentId).toBeNull();
    const summary = await runAssignment(prisma);
    expect(summary.newlyAssigned).toBe(0);
    const after = await snapshot();
    expect(after.slice(0, 9)).toEqual(before);
    expect(after[9]).toEqual(["R110", null, "no_matching_skill"]);
  });
});
