import { z } from "zod";
import { frequencies, paymentMethods, type PaymentMethod } from "../enums";
import { currencies, currencyCodes, methodCapabilities, purposes } from "./config";
import { checkMomoPhone, defaultMomoCountry, getMomoCountry, momoCountryCodes } from "./countries";

const optionalText = (max: number) => z.string().trim().max(max).optional().transform((value) => value || null);

/** Everything the donation form sends, checked on the server. Error messages are keys into `t.donation.errors`. */
export const donationSchema = z
  .object({
    currency: z.enum(currencyCodes),
    amount: z.coerce.number().finite(),
    frequency: z.enum(frequencies),
    purpose: z.enum(purposes),
    campaign: optionalText(120),
    method: z.enum(paymentMethods),
    donorType: z.enum(["individual", "organization"]),
    name: z.string().trim().min(2, "name").max(120),
    organization: optionalText(160),
    email: z.union([z.email("email").trim().toLowerCase(), z.literal("")]).optional().transform((value) => value || null),
    phone: optionalText(30),
    /** Country of the mobile money number (ISO code); Rwanda when the form doesn't say. */
    country: z.string().trim().toUpperCase().pipe(z.enum(momoCountryCodes)).optional().default(defaultMomoCountry),
    anonymous: z.literal("on").optional().transform(Boolean),
    message: optionalText(500),
  })
  .superRefine((data, ctx) => {
    const limits = currencies[data.currency];
    if (data.amount < limits.min || data.amount > limits.max) ctx.addIssue({ code: "custom", path: ["amount"], message: "amount" });
    const capability = methodCapabilities[data.method];
    if (!capability.currencies.includes(data.currency)) ctx.addIssue({ code: "custom", path: ["method"], message: "method" });
    if (!capability.frequencies.includes(data.frequency)) ctx.addIssue({ code: "custom", path: ["method"], message: "recurring" });
    if (capability.needsPhone) checkMobileMoney(data, ctx);
    if (data.donorType === "organization" && !data.organization) ctx.addIssue({ code: "custom", path: ["organization"], message: "organization" });
    if (data.purpose === "campaign" && !data.campaign) ctx.addIssue({ code: "custom", path: ["campaign"], message: "campaign" });
    if (!data.email && data.method === "card") ctx.addIssue({ code: "custom", path: ["email"], message: "email" });
  });

/** Mobile money needs a number valid for the chosen country, on a network that serves that country. */
function checkMobileMoney(data: { country: string; method: PaymentMethod; phone: string | null }, ctx: z.RefinementCtx) {
  if (data.method === "card") return;
  if (!getMomoCountry(data.country)?.providers.includes(data.method)) return void ctx.addIssue({ code: "custom", path: ["method"], message: "countryMethod" });
  if (!checkMomoPhone(data.country, data.phone ?? "").ok) ctx.addIssue({ code: "custom", path: ["phone"], message: "phone" });
}

export type DonationInput = z.infer<typeof donationSchema>;
