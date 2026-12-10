import "server-only";
import { adminApi } from "@/auth/admin-api";

export type SponsorAccountRow = {
  id: string;
  name: string;
  email: string;
  locale: string;
  verified: boolean;
  google: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  /** Children this sponsor has given to directly. */
  children: number;
  gifts: number;
  lastGiftAt: string | null;
  given: { currency: string; amountMinor: number }[];
};

export function listSponsors(): Promise<SponsorAccountRow[]> {
  return adminApi("/sponsors");
}
