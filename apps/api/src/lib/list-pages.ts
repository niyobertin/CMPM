import type { RequestHandler } from "express";

/**
 * `?pages=name:page:size,…` asks for one page of the named lists in a GET answer. The answer keeps its
 * fields and gains `pages.<name>` = { items, total, page, pageSize }; an answer that is itself a list
 * comes back as { all, pages } under the name `all`. Routes may offer extra lists in `response.locals.lists`.
 */
export const listPages: RequestHandler = (request, response, next) => {
  const wanted = parsePages(request.query.pages);
  if (request.method !== "GET" || wanted.length === 0) return next();
  const send = response.json.bind(response);
  response.json = (body) => {
    if (response.statusCode >= 400) return send(body);
    const answer = Array.isArray(body) ? { all: body } : (body as Record<string, unknown>);
    const lists: Record<string, unknown> = { ...answer, ...(response.locals.lists as Record<string, unknown>) };
    const found = wanted.flatMap(({ name, page, pageSize }) => {
      const list = Object.hasOwn(lists, name) ? lists[name] : null;
      return Array.isArray(list) ? [[name, pageOf(list, page, pageSize)] as const] : [];
    });
    return send({ ...answer, pages: Object.fromEntries(found) });
  };
  next();
};

/** A page past the end gives the last page instead of nothing. */
function pageOf(list: unknown[], page: number, pageSize: number) {
  const current = Math.min(page, Math.max(1, Math.ceil(list.length / pageSize)));
  return { items: list.slice((current - 1) * pageSize, current * pageSize), total: list.length, page: current, pageSize };
}

function parsePages(value: unknown) {
  if (typeof value !== "string") return [];
  return value.split(",").slice(0, 10).flatMap((part) => {
    const match = /^([A-Za-z0-9]{1,30}):([1-9]\d{0,5}):([1-9]\d{0,2})$/.exec(part);
    return match ? [{ name: match[1], page: Number(match[2]), pageSize: Math.min(Number(match[3]), 100) }] : [];
  });
}
