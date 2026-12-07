import type { PaymentProvider } from "./types";

/**
 * The Ministry's existing card gateway (PayPal fundraiser page), kept unchanged per contract (CMPM-6).
 * The donor completes the gift on PayPal with our reference in the note. PayPal does not report
 * back to us without API credentials, so finance confirms these donations in the dashboard
 * from the PayPal statement. TODO(provider): add PayPal webhooks when API access is granted.
 */
export function cardProvider(donationUrl: string): PaymentProvider {
  return {
    name: "paypal",
    method: "card",
    isTest: false,
    async initiate(request) {
      return { providerReference: `paypal-${request.reference}`, next: { type: "redirect", url: donationUrl } };
    },
    async checkStatus() {
      return "pending";
    },
  };
}
