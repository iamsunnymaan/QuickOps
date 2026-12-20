import { NextResponse } from "next/server";

export const ok = <T>(data: T, status = 200) => NextResponse.json({ data }, { status });

export const fail = (
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
) => NextResponse.json({ error: { code, message, ...(fields ? { fields } : {}) } }, { status });

export const serverError = (err: unknown) => {
  console.error(err);
  return fail(500, "internal_error", "Something went wrong on the server");
};
