import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const AGENTS = [
  { id: "A1", name: "Anika", skills: "api,ui", capacity: 4 },
  { id: "A2", name: "Dev", skills: "api,data", capacity: 5 },
  { id: "A3", name: "Mira", skills: "ui,data", capacity: 3 },
];

const REQUESTS = [
  ["R101", "Production API timeout", 1, "2026-11-10T09:00:00Z", "api", 3],
  ["R102", "Dashboard layout broken", 2, "2026-11-10T09:10:00Z", "ui", 2],
  ["R103", "Daily export failing", 1, "2026-11-10T09:20:00Z", "data", 2],
  ["R104", "Add API filter", 3, "2026-11-10T09:30:00Z", "api", 1],
  ["R105", "Security review request", 1, "2026-11-10T09:40:00Z", "security", 1],
  ["R106", "API retry handling", 2, "2026-11-10T09:50:00Z", "api", 3],
  ["R107", "Mobile navigation issue", 2, "2026-11-10T10:00:00Z", "ui", 2],
  ["R108", "Data cleanup", 2, "2026-11-10T10:10:00Z", "data", 3],
  ["R109", "Export field mapping", 3, "2026-11-10T10:20:00Z", "data", 1],
] as const;

async function main() {
  const [agentCount, requestCount] = await Promise.all([
    prisma.agent.count(),
    prisma.request.count(),
  ]);
  if (agentCount > 0 || requestCount > 0) {
    console.log("Database already seeded - leaving existing data untouched.");
    return;
  }

  await prisma.$transaction([
    prisma.agent.createMany({ data: AGENTS }),
    prisma.request.createMany({
      data: REQUESTS.map(([id, title, priority, createdAt, skill, effortPoints]) => ({
        id,
        title,
        priority,
        createdAt: new Date(createdAt),
        skill,
        effortPoints,
      })),
    }),
  ]);
  console.log(`Seeded ${AGENTS.length} agents and ${REQUESTS.length} requests.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
