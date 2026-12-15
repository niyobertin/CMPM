import { z } from "zod";
import { L, type LocalizedText } from "./localized";
import { slugSchema } from "./validation";

/** A project category as the API returns it. The Projects menu and the project form both read these records. */
export type ProjectCategory = {
  id: string;
  slug: string;
  name: LocalizedText;
  sortOrder: number;
  /** Inactive categories leave the menu and the project form; their projects keep them. */
  active: boolean;
};

/** What the public site needs from a category. */
export type PublicProjectCategory = Pick<ProjectCategory, "slug" | "name" | "sortOrder">;

/**
 * The starting set, loaded into the database by the migration and served when no database is configured.
 * After that, staff manage the list in the dashboard; nothing else in the code names a category.
 */
export const starterProjectCategories: { slug: string; name: string }[] = [
  { slug: "sponsorship", name: "Sponsorship" },
  { slug: "widows", name: "Widows" },
  { slug: "empowerment", name: "Empowerment" },
  { slug: "evangelism", name: "Evangelism" },
  { slug: "shelter", name: "Shelter" },
  { slug: "food-distribution", name: "Food Distribution" },
];

export const starterCategoryRecords: ProjectCategory[] = starterProjectCategories.map((category, index) => ({
  id: category.slug,
  slug: category.slug,
  name: L(category.name),
  sortOrder: index,
  active: true,
}));

const optionalText = z.string().trim().max(120).optional();

export const projectCategorySchema = z.object({
  slug: slugSchema.optional(),
  name: z.object({ en: z.string().trim().min(1, "Enter the category name.").max(120), fr: optionalText, sw: optionalText, rw: optionalText }),
  active: z.boolean().default(true),
});
export type ProjectCategoryInput = z.infer<typeof projectCategorySchema>;
