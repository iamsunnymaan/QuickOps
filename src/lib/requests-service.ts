import { Prisma, type PrismaClient } from "@prisma/client";
import type { CreateRequestInput } from "./validation";

/** Next ID is "R" + (highest numeric suffix + 1); seed data occupies R101-R109. */
async function nextRequestId(db: Pick<PrismaClient, "request">): Promise<string> {
  const rows = await db.request.findMany({ select: { id: true } });
  const max = rows.reduce((m, r) => Math.max(m, Number(r.id.replace(/\D/g, "")) || 0), 100);
  return `R${max + 1}`;
}

/** Creates an unassigned request with a server-generated ID and UTC timestamp. */
export async function createRequest(db: PrismaClient, input: CreateRequestInput) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.$transaction(async (tx) =>
        tx.request.create({
          data: { ...input, id: await nextRequestId(tx), createdAt: new Date() },
          include: { assignedAgent: { select: { id: true, name: true } } },
        }),
      );
    } catch (err) {
      const idCollision =
        err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!idCollision || attempt === 4) throw err;
    }
  }
  throw new Error("unreachable");
}
