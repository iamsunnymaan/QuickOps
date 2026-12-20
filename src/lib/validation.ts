import { PRIORITIES, SKILLS, type Priority, type Skill } from "@/types";

export interface CreateRequestInput {
  title: string;
  priority: Priority;
  skill: Skill;
  effortPoints: number;
}

export type ValidationResult =
  | { ok: true; value: CreateRequestInput }
  | { ok: false; fields: Record<string, string> };

export function validateCreateRequest(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, fields: { body: "Request body must be a JSON object" } };
  }
  const { title, priority, skill, effortPoints } = body as Record<string, unknown>;
  const fields: Record<string, string> = {};

  if (title === undefined || title === null) {
    fields.title = "Title is required";
  } else if (typeof title !== "string") {
    fields.title = "Title must be a string";
  } else if (title.trim().length < 3) {
    fields.title = "Title must be at least 3 characters";
  } else if (title.trim().length > 120) {
    fields.title = "Title must be at most 120 characters";
  }

  if (priority === undefined || priority === null) {
    fields.priority = "Priority is required";
  } else if (!PRIORITIES.includes(priority as Priority)) {
    fields.priority = "Priority must be 1, 2, or 3";
  }

  if (skill === undefined || skill === null) {
    fields.skill = "Skill is required";
  } else if (!SKILLS.includes(skill as Skill)) {
    fields.skill = `Skill must be one of: ${SKILLS.join(", ")}`;
  }

  if (effortPoints === undefined || effortPoints === null) {
    fields.effortPoints = "Effort points are required";
  } else if (
    typeof effortPoints !== "number" ||
    !Number.isInteger(effortPoints) ||
    effortPoints < 1 ||
    effortPoints > 5
  ) {
    fields.effortPoints = "Effort points must be an integer from 1 to 5";
  }

  if (Object.keys(fields).length > 0) return { ok: false, fields };

  return {
    ok: true,
    value: {
      title: (title as string).trim(),
      priority: priority as Priority,
      skill: skill as Skill,
      effortPoints: effortPoints as number,
    },
  };
}
