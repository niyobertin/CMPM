import { photos } from "./photos";

/** The long stories behind the home page cards: which text each address shows, and its photos (shown whole). */
export const sponsorStories = {
  "two-little-lives": { key: "twins", images: [photos.brittTwinsSeated, photos.brittTwinsStanding] },
  "why-mama-britt-sponsors": { key: "britt", images: [photos.brittTwinsStanding, photos.mamaBritt] },
} as const;

export type SponsorStorySlug = keyof typeof sponsorStories;
