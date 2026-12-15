import type { ContentType } from "@cmp/shared/resources";

/** Cache tags shared by public reads (`cacheTag`) and admin writes (`updateTag`). */
export const contentTag = (type: ContentType) => `content:${type}`;
export const settingsTag = "settings";
export const projectCategoriesTag = "project-categories";
