import { z } from "zod";
import { frequencies, paymentMethods } from "../enums";
import { currencies, currencyCodes, methodCapabilities, normalizeRwandaPhone, purposes } from "./config";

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
    anonymous: z.literal("on").optional().transform(Boolean),
    message: optionalText(500),
  })
  .superRefine((data, ctx) => {
    const limits = currencies[data.currency];
    if (data.amount < limits.min || data.amount > limits.max) ctx.addIssue({ code: "custom", path: ["amount"], message: "amount" });
    const capability = methodCapabilities[data.method];
    if (!capability.currencies.includes(data.currency)) ctx.addIssue({ code: "custom", path: ["method"], message: "method" });
    if (!capability.frequencies.includes(data.frequency)) ctx.addIssue({ code: "custom", path: ["method"], message: "recurring" });
    if (capability.needsPhone && !normalizeRwandaPhone(data.phone ?? "")) ctx.addIssue({ code: "custom", path: ["phone"], message: "phone" });
    if (data.donorType === "organization" && !data.organization) ctx.addIssue({ code: "custom", path: ["organization"], message: "organization" });
    if (data.purpose === "campaign" && !data.campaign) ctx.addIssue({ code: "custom", path: ["campaign"], message: "campaign" });
    if (!data.email && data.method === "card") ctx.addIssue({ code: "custom", path: ["email"], message: "email" });
  });

export type DonationInput = z.infer<typeof donationSchema>;
