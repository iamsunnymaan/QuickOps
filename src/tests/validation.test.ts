import { describe, it, expect } from "vitest";
import { validateCreateRequest } from "@/lib/validation";

const valid = { title: "Fix login bug", priority: 2, skill: "api", effortPoints: 3 };
const fieldsOf = (body: unknown) => {
  const r = validateCreateRequest(body);
  return r.ok ? null : r.fields;
};

describe("validateCreateRequest", () => {
  it("accepts valid input and trims the title", () => {
    const r = validateCreateRequest({ ...valid, title: "  Fix login bug  " });
    expect(r).toEqual({ ok: true, value: valid });
  });

  it("rejects missing title", () => {
    const { title: _t, ...rest } = valid;
    expect(fieldsOf(rest)?.title).toMatch(/required/i);
  });

  it("rejects too short / too long / non-string title", () => {
    expect(fieldsOf({ ...valid, title: "ab" })?.title).toMatch(/at least 3/);
    expect(fieldsOf({ ...valid, title: "   a  " })?.title).toMatch(/at least 3/);
    expect(fieldsOf({ ...valid, title: "x".repeat(121) })?.title).toMatch(/at most 120/);
    expect(fieldsOf({ ...valid, title: 42 })?.title).toBeDefined();
    expect(validateCreateRequest({ ...valid, title: "x".repeat(120) }).ok).toBe(true);
  });

  it("rejects invalid priority", () => {
    for (const priority of [0, 4, 1.5, "1", null, undefined]) {
      expect(fieldsOf({ ...valid, priority })?.priority).toBeDefined();
    }
  });

  it("rejects invalid skill", () => {
    for (const skill of ["devops", "API", "", 1, undefined]) {
      expect(fieldsOf({ ...valid, skill })?.skill).toBeDefined();
    }
  });

  it("rejects effort points outside 1-5 or non-integer", () => {
    for (const effortPoints of [0, 6, -1, 2.5, "3", undefined]) {
      expect(fieldsOf({ ...valid, effortPoints })?.effortPoints).toBeDefined();
    }
    for (const effortPoints of [1, 5]) {
      expect(validateCreateRequest({ ...valid, effortPoints }).ok).toBe(true);
    }
  });

  it("rejects non-object bodies", () => {
    for (const body of [null, "text", 5, [], undefined]) {
      expect(fieldsOf(body)?.body).toBeDefined();
    }
  });
});
