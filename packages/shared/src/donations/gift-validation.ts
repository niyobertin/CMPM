import { z } from "zod";

export const giftCategories = ["clothing", "school", "building", "medical", "food", "other"] as const;
export const giftDeliveries = ["drop_off", "pickup", "shipping"] as const;

const optionalText = (max: number) => z.string().trim().max(max).optional().transform((value) => value || null);

/** The public in-kind gift offer form (CMPM-10), checked on the server. */
export const giftSchema = z
  .object({
    category: z.enum(giftCategories),
    description: z.string().trim().min(3, "description").max(1000),
    quantity: z.coerce.number().int().min(1, "quantity").max(1_000_000),
    unit: z.string().trim().min(1, "unit").max(40),
    estimatedValue: z.union([z.coerce.number().min(0).max(1_000_000_000), z.literal("")]).optional().transform((v) => (v === "" || v === undefined ? null : v)),
    intendedFor: optionalText(200),
    delivery: z.enum(giftDeliveries),
    name: z.string().trim().min(2, "name").max(120),
    organization: optionalText(160),
    email: z.union([z.email("email").trim().toLowerCase(), z.literal("")]).optional().transform((value) => value || null),
    phone: optionalText(30),
  })
  .refine((gift) => gift.email || gift.phone, { path: ["email"], message: "contact" });

export type GiftInput = z.infer<typeof giftSchema>;
