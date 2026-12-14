import type { PaymentMethod } from "@cmp/shared/enums";

export type PaymentRequest = {
  reference: string;
  amountMinor: number;
  currency: string;
  /** Rwanda MSISDN (2507XXXXXXXX) for mobile money. */
  phone?: string;
  description: string;
  frequency: "once" | "monthly";
  /** Donor's email, prefilled on hosted payment pages. */
  email?: string;
  /** Our thank-you page for this gift; hosted payment pages send the donor back here. */
  returnUrl: string;
};

export type NextStep =
  /** Donor finishes on the provider's page. */
  | { type: "redirect"; url: string }
  /** Donor approves the prompt on their phone; we poll the provider. */
  | { type: "approve_on_phone" };

export type InitiateResult = { providerReference: string; next: NextStep };

/** What the provider reports. Never trust a callback body: always confirm with `checkStatus`. */
export type ProviderStatus = "pending" | "succeeded" | "failed";

export interface PaymentProvider {
  /** Stored on the donation; also used in callback URLs. */
  name: string;
  method: PaymentMethod;
  /** True for the local simulator: donations are flagged as tests. */
  isTest: boolean;
  initiate(request: PaymentRequest): Promise<InitiateResult>;
  checkStatus(providerReference: string, eventType?: string): Promise<ProviderStatus>;
}
