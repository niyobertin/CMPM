import { paymentMethods } from "@cmp/shared/enums";

/** What the report pages can narrow confirmed gifts by. Anything malformed is ignored. */
export type Filters = { from?: string; to?: string; method?: string; purpose?: string };

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

export function filtersFrom(query: Record<string, unknown>): Filters {
  const { from, to, method, purpose } = query;
  return {
    from: isDate(from) ? from : undefined,
    to: isDate(to) ? to : undefined,
    method: paymentMethods.find((known) => known === method),
    purpose: typeof purpose === "string" && /^[a-z_]{1,30}$/.test(purpose) ? purpose : undefined,
  };
}

/** The WHERE clause for confirmed donations (aliased `d`) matching the filters; values go in as parameters. */
export function confirmed({ from, to, method, purpose }: Filters) {
  const params: unknown[] = [];
  let where = `d.status = 'succeeded'`;
  if (from) where += ` AND d.created_at >= ($${params.push(from)}::date AT TIME ZONE 'Africa/Kigali')`;
  if (to) where += ` AND d.created_at < (($${params.push(to)}::date + 1) AT TIME ZONE 'Africa/Kigali')`;
  if (method) where += ` AND d.method = $${params.push(method)}`;
  if (purpose) where += ` AND d.purpose = $${params.push(purpose)}`;
  return { where, params };
}
