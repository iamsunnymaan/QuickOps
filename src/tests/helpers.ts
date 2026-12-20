import { execSync } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import type { EngineAgent, EngineRequest } from "@/types";

export const agent = (id: string, skills: string[], capacity: number): EngineAgent => ({
  id,
  skills,
  capacity,
});

export const req = (
  id: string,
  skill: string,
  effortPoints: number,
  opts: Partial<EngineRequest> = {},
): EngineRequest => ({
  id,
  skill,
  effortPoints,
  priority: 2,
  createdAt: new Date("2026-11-10T09:00:00Z"),
  assignedAgentId: null,
  ...opts,
});

/** Points Prisma at a throw-away SQLite file and applies the real migrations. */
export function useTestDatabase(name: string): string {
  const file = path.resolve(__dirname, `../../prisma/${name}.db`);
  for (const f of [file, `${file}-journal`]) if (fs.existsSync(f)) fs.rmSync(f);
  process.env.DATABASE_URL = `file:./${name}.db`;
  execSync("npx prisma migrate deploy", {
    env: process.env,
    stdio: "pipe",
    cwd: path.resolve(__dirname, "../.."),
  });
  return file;
}

export function seedData() {
  return {
    agents: [
      { id: "A1", name: "Anika", skills: "api,ui", capacity: 4 },
      { id: "A2", name: "Dev", skills: "api,data", capacity: 5 },
      { id: "A3", name: "Mira", skills: "ui,data", capacity: 3 },
    ],
    requests: [
      ["R101", "Production API timeout", 1, "09:00", "api", 3],
      ["R102", "Dashboard layout broken", 2, "09:10", "ui", 2],
      ["R103", "Daily export failing", 1, "09:20", "data", 2],
      ["R104", "Add API filter", 3, "09:30", "api", 1],
      ["R105", "Security review request", 1, "09:40", "security", 1],
      ["R106", "API retry handling", 2, "09:50", "api", 3],
      ["R107", "Mobile navigation issue", 2, "10:00", "ui", 2],
      ["R108", "Data cleanup", 2, "10:10", "data", 3],
      ["R109", "Export field mapping", 3, "10:20", "data", 1],
    ].map(([id, title, priority, t, skill, effortPoints]) => ({
      id: id as string,
      title: title as string,
      priority: priority as number,
      createdAt: new Date(`2026-11-10T${t}:00Z`),
      skill: skill as string,
      effortPoints: effortPoints as number,
    })),
  };
}
