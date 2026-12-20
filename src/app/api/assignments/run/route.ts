import { prisma } from "@/lib/prisma";
import { ok, serverError } from "@/lib/api";
import { runAssignment } from "@/lib/assignment-engine";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    return ok(await runAssignment(prisma));
  } catch (err) {
    return serverError(err);
  }
}
