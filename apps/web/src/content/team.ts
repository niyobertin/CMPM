import type { TeamMember } from "./types";

// TODO(client): replace with the real leadership team (name, title, short bio, photo).
// TODO(api): later from GET /api/v1/team (admin "Team / Leadership" screen).
const team: TeamMember[] = [
  { slug: "member-1", name: "[Name]", role: "[Founder & Director]", bio: "[Short bio — two or three sentences.]" },
  { slug: "member-2", name: "[Name]", role: "[Country Director, Rwanda]", bio: "[Short bio — two or three sentences.]" },
  { slug: "member-3", name: "[Name]", role: "[Programmes Coordinator]", bio: "[Short bio — two or three sentences.]" },
  { slug: "member-4", name: "[Name]", role: "[Finance & Partnerships]", bio: "[Short bio — two or three sentences.]" },
];

export async function getTeam(): Promise<TeamMember[]> {
  return team;
}
