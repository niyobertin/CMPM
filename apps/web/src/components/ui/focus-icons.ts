import { BookOpen, Droplet, House, Sun, Users, type LucideIcon } from "lucide-react";
import type { GalleryTag } from "@/content/types";

/** One icon per focus area, used on cards, filters and badges. */
export const focusIcons: Record<GalleryTag, LucideIcon> = {
  shelter: House,
  water: Droplet,
  light: Sun,
  learning: BookOpen,
  community: Users,
};
