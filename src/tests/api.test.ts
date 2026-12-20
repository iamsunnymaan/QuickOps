import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { seedData, useTestDatabase } from "./helpers";

let prisma: PrismaClient;
let requests: typeof import("@/app/api/requests/route");
let agents: typeof import("@/app/api/agents/route");
let run: typeof import("@/app/api/assignments/run/route");

beforeAll(async () => {
  useTestDatabase("test-api");
  const { PrismaClient } = await import("@prisma/client");
  prisma = new PrismaClient();
  requests = await import("@/app/api/requests/route");
  agents = await import("@/app/api/agents/route");
  run = await import("@/app/api/assignments/run/route");
  const { agents: a, requests: r } = seedData();
  await prisma.agent.createMany({ data: a });
  await prisma.request.createMany({ data: r });
});

afterAll(async () => {
  await prisma.$disconnect();
});

const post = (body: string) =>
  requests.POST(
    new Request("http://localhost/api/requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    }),
  );

describe("POST /api/requests", () => {
  it("returns 400 for malformed JSON", async () => {
    const res = await post("{not json");
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("invalid_json");
  });

  it("returns 422 with per-field messages for invalid input", async () => {
    const res = await post(JSON.stringify({ title: "ab", priority: 9, skill: "x", effortPoints: 0 }));
    expect(res.status).toBe(422);
    const { error } = await res.json();
    expect(Object.keys(error.fields).sort()).toEqual(["effortPoints", "priority", "skill", "title"]);
  });

  it("returns 422 when the title is missing", async () => {
    const res = await post(JSON.stringify({ priority: 1, skill: "api", effortPoints: 1 }));
    expect(res.status).toBe(422);
    expect((await res.json()).error.fields.title).toBeDefined();
  });

  it("creates an unassigned request with generated id and UTC timestamp", async () => {
    const res = await post(
      JSON.stringify({ title: "New thing", priority: 1, skill: "ui", effortPoints: 2 }),
    );
    expect(res.status).toBe(201);
    const { data } = await res.json();
    expect(data.id).toBe("R110");
    expect(data.status).toBe("unassigned");
    expect(data.createdAt).toMatch(/Z$/);
  });
});

describe("GET endpoints and run", () => {
  it("GET /api/agents returns capacity fields", async () => {
    const { data } = await (await agents.GET()).json();
    expect(data).toHaveLength(3);
    expect(data[0]).toMatchObject({ id: "A1", name: "Anika", skills: ["api", "ui"], capacity: 4, usedCapacity: 0, remainingCapacity: 4 });
  });

  it("POST /api/assignments/run assigns, then repeats safely", async () => {
    const first = (await (await run.POST()).json()).data;
    expect(first.newlyAssigned).toBeGreaterThan(0);
    const listed = (await (await requests.GET()).json()).data;
    expect(listed.find((r: { id: string }) => r.id === "R101").assignedAgent).toEqual({ id: "A2", name: "Dev" });
    expect(listed.find((r: { id: string }) => r.id === "R105").unassignedReason).toBe("no_matching_skill");

    const second = (await (await run.POST()).json()).data;
    expect(second.newlyAssigned).toBe(0);
    expect(second.agents).toEqual(first.agents);
  });
});
