import type { TeamMember } from "../content-types";
import { photos } from "./photos";

// Leadership as listed on comfortmypeople.org/our-team.
// TODO(client): replace the one-line bios with two or three sentences each.
export const teamSeed: TeamMember[] = [
  { slug: "willy-rumenera", name: "Willy Rumenera", role: "Founder", bio: "Founded Comfort My People to bring hope to families in Rwanda.", photo: photos.willy },
  { slug: "tisha-boney", name: "Tisha Boney", role: "President", bio: "Leads Comfort My People International and its sponsorship programme.", photo: photos.tisha },
  { slug: "davis-mulz", name: "Davis Mulz", role: "Media Director", bio: "Tells the ministry's story through photos and film.", photo: photos.davis },
  { slug: "shelby-van-brunt", name: "Shelby Van Brunt", role: "Assistant / Secretary", bio: "Keeps the ministry's records and supports the team.", photo: photos.shelby },
];
