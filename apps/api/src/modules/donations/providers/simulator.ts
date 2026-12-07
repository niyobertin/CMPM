import { randomUUID } from "node:crypto";
import type { PaymentMethod } from "@cmp/shared/enums";
import type { PaymentProvider, ProviderStatus } from "./types";

const APPROVAL_SECONDS = 6;

/**
 * Local stand-in for MTN MoMo / Airtel Money so the whole flow can be tested without
 * merchant accounts. Enabled only with PAYMENTS_SIMULATOR=1. Never moves money.
 *
 * Behaviour: the payment succeeds ~6 s after it starts; phone numbers ending in 9 fail.
 */
export function simulatorProvider(method: PaymentMethod): PaymentProvider {
  return {
    name: `simulator_${method}`,
    method,
    isTest: true,
    async initiate(request) {
      const outcome = request.phone?.endsWith("9") ? "fail" : "ok";
      return { providerReference: `sim-${Date.now()}-${outcome}-${randomUUID().slice(0, 8)}`, next: { type: "approve_on_phone" } };
    },
    async checkStatus(providerReference): Promise<ProviderStatus> {
      const [, startedAt, outcome] = providerReference.split("-");
      if (Date.now() - Number(startedAt) < APPROVAL_SECONDS * 1000) return "pending";
      return outcome === "ok" ? "succeeded" : "failed";
    },
  };
}
