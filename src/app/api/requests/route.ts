import { prisma } from "@/lib/prisma";
import { fail, ok, serverError } from "@/lib/api";
import { validateCreateRequest } from "@/lib/validation";
import { createRequest } from "@/lib/requests-service";
import { sortRequests } from "@/lib/assignment-engine";
import { toRequestDTO } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await prisma.request.findMany({
      include: { assignedAgent: { select: { id: true, name: true } } },
    });
    return ok(sortRequests(rows).map(toRequestDTO));
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail(400, "invalid_json", "Request body must be valid JSON");
  }

  const result = validateCreateRequest(body);
  if (!result.ok) {
    return fail(422, "validation_error", "Validation failed", result.fields);
  }

  try {
    const created = await createRequest(prisma, result.value);
    return ok(toRequestDTO(created), 201);
  } catch (err) {
    return serverError(err);
  }
}
