import { brands, isRegion, type Brand, type Region } from "@cmp/shared/region";
import { notFound } from "next/navigation";
import { region } from "next/root-params";

/** The visitor's region, read from the `[region]` root segment the proxy rewrote the request to. Server Components only. */
export async function getRegion(): Promise<Region> {
  const value = await region();
  if (!isRegion(value)) notFound();
  return value;
}

/** Names and logo wording for the visitor's region. Use this instead of hard-coding the organisation name. */
export async function getBrand(): Promise<Brand> {
  return brands[await getRegion()];
}
