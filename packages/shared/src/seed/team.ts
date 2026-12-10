import type { TeamMember } from "../content-types";
import { photos } from "./photos";

// Leadership as listed on comfortmypeople.org/our-team.
// TODO(client): add contact details for anyone who agrees to share them.
export const teamSeed: TeamMember[] = [
  { slug: "willy-rumenera", name: "Willy Rumenera", role: "Founder", photo: photos.willy },
  { slug: "tisha-boney", name: "Tisha Boney", role: "President", photo: photos.tisha },
  { slug: "davis-mulz", name: "Davis Mulz", role: "Media Director", photo: photos.davis },
  { slug: "shelby-van-brunt", name: "Shelby Van Brunt", role: "Assistant / Secretary", photo: photos.shelby },
];
