import { cacheLife } from "next/cache";
import { photos } from "./photos";
import type { GalleryPhoto, ImpactStat, Partner, Testimonial } from "./types";

// TODO(api): testimonials come from the CMS (approved stories only).
const testimonials: Testimonial[] = [
  {
    slug: "kampire-thaciana",
    name: "Kampire Thaciana",
    role: "Homeowner",
    quote: "My house currently has been a shining testimony of the Lord in the whole village.",
    story:
      "My house currently has been a shining testimony of the Lord in the whole village. Because of the love and goodness that CMP showed me… Then they acquired and installed for me a water tank of 2500 litres by which we can harvest and store rain water – useful for weeks.",
    image: photos.kampire,
    focus: "shelter",
  },
  {
    slug: "maria-mukadepite",
    name: "Maria Mukadepite",
    role: "Widow and mother",
    quote:
      "God, in His goodness, has pulled us out of the depth of sorrow and raised us out of the mud of suffering with my children.",
    story:
      "I am a widow with six children and one adopted orphan. My husband passed away 13 years ago. After his departure life became unbearably difficult. My husband had been the sole family breadwinner. This testimony, therefore, is about how God, in His goodness, has pulled us out of the depth of sorrow and raised us out of the mud of suffering with my children.",
    image: photos.maria,
    focus: "shelter",
  },
];

// Real partners listed on comfortmypeopleglobal.com.
const partners: Partner[] = [
  { name: "Comfort My People Rwanda", url: "http://www.comfortmypeoplerwanda.org/" },
  { name: "River's Promise", url: "https://www.riverspromise.com/", logo: "/images/partners/rivers-promise.jpg" },
  { name: "Azizi Life", url: "https://azizilife.com/", logo: "/images/partners/azizi-life.png" },
  { name: "Teen Challenge Rwanda", url: "http://www.comfortmypeoplerwanda.org/how-we-help/teen-challenge/", logo: "/images/partners/teen-challenge.png" },
];

/** First house dedication on record (comfortmypeopleglobal.com, November 2015). */
const servingSince = 2015;

// TODO(client): confirm these figures with the ministry (later: admin Settings).
const impactFigures = { students: 50, families: 120, projects: 30 };

const gallery: GalleryPhoto[] = [
  { ...photos.newHouse, tag: "shelter" },
  { ...photos.waterTanks, tag: "water" },
  { ...photos.solarGroup, tag: "light" },
  { ...photos.learningClass, tag: "learning" },
  { ...photos.crowdCelebrating, tag: "community" },
  { ...photos.hillsAndBananas, tag: "community" },
  { ...photos.newHouseFamily, tag: "shelter" },
  { ...photos.plastering, tag: "shelter" },
  { ...photos.waterLadder, tag: "water" },
  { ...photos.solarDistribution, tag: "light" },
  { ...photos.learningGroup, tag: "learning" },
  { ...photos.childrenGathering, tag: "community" },
  { ...photos.houseFrame, tag: "shelter" },
  { ...photos.waterInstall, tag: "water" },
  { ...photos.solarTraining, tag: "light" },
  { ...photos.crowdHills, tag: "community" },
  { ...photos.dedication, tag: "shelter" },
  { ...photos.mothersAndChildren, tag: "community" },
];

export async function getTestimonials(): Promise<Testimonial[]> {
  return testimonials;
}

export async function getPartners(): Promise<Partner[]> {
  return partners;
}

/** Cached daily so "years of service" stays current without making pages dynamic. */
export async function getImpactStats(): Promise<ImpactStat[]> {
  "use cache";
  cacheLife("days");
  return [
    { key: "students", value: impactFigures.students, suffix: "+" },
    { key: "families", value: impactFigures.families, suffix: "+" },
    { key: "projects", value: impactFigures.projects, suffix: "+" },
    { key: "years", value: new Date().getFullYear() - servingSince },
  ];
}

export async function getGalleryPhotos(): Promise<GalleryPhoto[]> {
  return gallery;
}
