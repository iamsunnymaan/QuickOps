import { prisma } from "@/lib/prisma";
import { getAgentsWithCapacity } from "@/lib/assignment-engine";
import { ok, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return ok(await getAgentsWithCapacity(prisma));
  } catch (err) {
    return serverError(err);
  }
}
