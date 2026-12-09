import type { NextFunction, Request, Response } from "express";
import { z } from "zod";

/** An error with an HTTP status; anything thrown in a route turns into a JSON response. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const notFound = (what = "Not found") => new HttpError(404, what);
export const badRequest = (message: string, fields?: Record<string, string>) => new HttpError(400, message, fields);

/** First message per field, keyed by the top-level field name. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

/** Parses `value` with `schema` or throws a 400 listing the invalid fields. */
export function parse<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw badRequest("Please fix the highlighted fields.", fieldErrors(result.error));
  return result.data;
}

/** A single route parameter as a string (Express 5 types allow arrays). */
export function param(request: Request, name: string): string {
  const value = request.params[name];
  return Array.isArray(value) ? value[0] : String(value ?? "");
}

/** Errors from Express's body parsers (bad JSON, body too large) carry a safe 4xx status. */
function clientBodyError(error: unknown): number | null {
  const status = (error as { status?: unknown; expose?: unknown } | null)?.status;
  const exposed = (error as { expose?: unknown } | null)?.expose === true;
  return exposed && typeof status === "number" && status >= 400 && status < 500 ? status : null;
}

const bodyErrorMessages: Record<number, string> = { 413: "The request is too large." };

export function errorHandler(error: unknown, _request: Request, response: Response, _next: NextFunction) {
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.message, fields: error.fields });
    return;
  }
  const clientStatus = clientBodyError(error);
  if (clientStatus) {
    response.status(clientStatus).json({ error: bodyErrorMessages[clientStatus] ?? "The request could not be read. Please send valid JSON." });
    return;
  }
  console.error(error);
  response.status(500).json({ error: "Something went wrong on our side." });
}

export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
