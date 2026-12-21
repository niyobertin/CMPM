import {
  Bell, BarChart3, CalendarDays, ClipboardList, GraduationCap, Type, Scale, HandCoins, Package, FolderOpen, Handshake, Images, LayoutGrid, Mail, MessageSquareQuote,
  HeartHandshake, Network, Tags, Newspaper, PenLine, Settings, Target, UserCog, Users, UsersRound, type LucideIcon,
} from "lucide-react";
import type { NavIcon } from "./nav-items";

/** One icon per dashboard area: used in the menu and on that area's empty state. */
export const navIcons: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutGrid, news: Newspaper, events: CalendarDays, programmes: Network, categories: Tags, campaigns: Target,
  testimonials: MessageSquareQuote, team: UsersRound, gallery: Images, partners: Handshake,
  media: FolderOpen, texts: Type, donations: HandCoins, students: GraduationCap, gifts: Package, reports: BarChart3, reconciliation: Scale, messages: Mail, notifications: Bell, letters: PenLine, sponsors: HeartHandshake, sponsorships: ClipboardList, subscribers: Users, settings: Settings, users: UserCog,
  audit: ClipboardList, account: UserCog,
};
