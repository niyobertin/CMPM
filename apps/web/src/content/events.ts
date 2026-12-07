import { photos } from "./photos";
import type { EventItem } from "./types";

// TODO(api): replace with GET /api/v1/events?locale=. Sample events until the CMS is live.
const events: EventItem[] = [
  {
    slug: "community-outreach-2027",
    title: "Community outreach",
    summary: "A time to connect with families, share updates and support community needs.",
    body: ["Join our team as we visit families, share updates on projects and listen to the needs of the community."],
    startsAt: "2027-02-14",
    time: "09:00 – 15:00",
    location: "Rwanda",
    image: photos.communityMeeting,
    isUpcoming: true,
  },
  {
    slug: "learning-activity-day",
    title: "Learning activity day",
    summary: "A focused day that encourages learning, creativity and skills for a brighter future.",
    body: ["Children take part in reading, writing and creative activities led by volunteers and teachers."],
    startsAt: "2027-03-06",
    time: "10:00 – 14:00",
    location: "Rwanda",
    image: photos.learningGroup,
    isUpcoming: true,
  },
  {
    slug: "shelter-support-build",
    title: "Shelter support build",
    summary: "A hands-on build to improve safe and dignified shelter for a family in need.",
    body: ["Volunteers and local builders work together to raise the walls and roof of a family's new home."],
    startsAt: "2027-04-10",
    time: "08:00 – 16:00",
    location: "Rwanda",
    image: photos.houseFrame,
    isUpcoming: true,
  },
  {
    slug: "solar-kit-distribution",
    title: "Solar kit distribution",
    summary: "Families received solar kits and hands-on training to use and care for them.",
    body: ["Dozens of families gathered to receive their solar kits and learn how to install and maintain them."],
    startsAt: "2026-09-12",
    time: "09:00 – 13:00",
    location: "Rwanda",
    image: photos.solarDistribution,
    isUpcoming: false,
  },
  {
    slug: "water-project-activity",
    title: "Water project activity",
    summary: "Volunteers installed gutters and tanks to expand reliable water access.",
    body: ["A team of volunteers fitted gutters and storage tanks so families can collect rainwater at home."],
    startsAt: "2026-07-18",
    time: "08:30 – 15:00",
    location: "Rwanda",
    image: photos.waterLadder,
    isUpcoming: false,
  },
  {
    slug: "house-dedication",
    title: "House dedication",
    summary: "Neighbours and partners celebrated a family's new home together.",
    body: ["We gathered with the family, their neighbours and partners to pray over and dedicate their new home."],
    startsAt: "2026-05-23",
    time: "11:00 – 13:00",
    location: "Rwanda",
    image: photos.dedication,
    isUpcoming: false,
  },
];

export async function getEvents(): Promise<EventItem[]> {
  return events;
}

export async function getUpcomingEvents(limit?: number): Promise<EventItem[]> {
  return events.filter((event) => event.isUpcoming).slice(0, limit);
}

export async function getPastEvents(limit?: number): Promise<EventItem[]> {
  return events.filter((event) => !event.isUpcoming).slice(0, limit);
}

export async function getEvent(slug: string): Promise<EventItem | undefined> {
  return events.find((event) => event.slug === slug);
}
