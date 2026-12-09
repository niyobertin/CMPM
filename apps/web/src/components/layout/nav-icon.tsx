import { CalendarDays, ChartNoAxesColumnIncreasing, GraduationCap, House, Images, Info, Mail, Newspaper, type LucideIcon } from "lucide-react";
import type { NavIcon as NavIconName } from "@/config/navigation";
import { cn } from "@/lib/cn";

const icons: Record<NavIconName, LucideIcon> = {
  info: Info,
  mail: Mail,
  home: House,
  chart: ChartNoAxesColumnIncreasing,
  news: Newspaper,
  calendar: CalendarDays,
  image: Images,
  student: GraduationCap,
};

/** Small lucide icon for a header menu link. */
export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  const Icon = icons[name];
  return <Icon className={cn("size-5 shrink-0", className)} aria-hidden />;
}
