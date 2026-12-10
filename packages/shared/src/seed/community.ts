import { photos } from "./photos";
import type { GalleryPhoto, Partner, Testimonial } from "../content-types";

// Approved stories only.
export const testimonialsSeed: Testimonial[] = [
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
export const partnersSeed: Partner[] = [
  { name: "Comfort My People Rwanda", url: "http://www.comfortmypeoplerwanda.org/" },
  { name: "River's Promise", url: "https://www.riverspromise.com/", logo: "/images/partners/rivers-promise.jpg" },
  { name: "Azizi Life", url: "https://azizilife.com/", logo: "/images/partners/azizi-life.png" },
  { name: "Teen Challenge Rwanda", url: "http://www.comfortmypeoplerwanda.org/how-we-help/teen-challenge/", logo: "/images/partners/teen-challenge.png" },
];

/** First house dedication on record (comfortmypeopleglobal.com, November 2015). */
export const servingSince = 2015;

// TODO(client): confirm these figures with the ministry (editable in admin Settings).
export const impactFigures = { students: 50, families: 120, projects: 30 };

export const gallerySeed: GalleryPhoto[] = [
  { ...photos.newHouse, tag: "shelter" },
  { ...photos.waterTanks, tag: "water" },
  { ...photos.solarGroup, tag: "light" },
  { ...photos.learningClass, tag: "learning" },
  { ...photos.crowdCelebrating, tag: "community" },
  { ...photos.greetingChildren, tag: "community" },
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
  { ...photos.foodGift, tag: "community" },
  { ...photos.foodJoy, tag: "community" },
  { ...photos.communityMeeting, tag: "community" },
  { ...photos.sponsorClass, tag: "learning" },
  { ...photos.childrenPlaying, tag: "learning" },
  { ...photos.christmasChildren, tag: "community" },
  { ...photos.missionCrowd, tag: "community" },
  { ...photos.foodSacks, tag: "community" },
  { ...photos.carryingFood, tag: "community" },
  { ...photos.shoesGift, tag: "community" },
  { ...photos.outreachTeam, tag: "community" },
  { ...photos.villageWelcome, tag: "community" },
  { ...photos.villageVisit, tag: "community" },
  { ...photos.hillsCelebration, tag: "community" },
  { ...photos.visitorBaby, tag: "community" },
  // Outreach day, October 2026
  { ...photos.flourDistributionCrowd, tag: "community" },
  { ...photos.flourHandout, tag: "community" },
  { ...photos.mothersWithFlour, tag: "community" },
  { ...photos.communityCelebration, tag: "community" },
  { ...photos.flourBags, tag: "community" },
  { ...photos.flourBagsRows, tag: "community" },
  { ...photos.flourHandout2, tag: "community" },
  { ...photos.volunteersWithFlour, tag: "community" },
  { ...photos.mothersWithFlour2, tag: "community" },
  { ...photos.distributionGathering, tag: "community" },
  { ...photos.villageWalk, tag: "community" },
  { ...photos.elderInYard, tag: "community" },
  { ...photos.familyGroup, tag: "community" },
  { ...photos.hillsideWave, tag: "community" },
  { ...photos.visitWithMothers, tag: "community" },
  { ...photos.teamWithVillagers, tag: "community" },
  { ...photos.visitorWithBaby, tag: "community" },
  { ...photos.communityDance, tag: "community" },
];
