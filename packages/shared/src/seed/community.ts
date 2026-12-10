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
  // Sponsor testimonies published on comfortmypeople.org/testimonies.
  {
    slug: "breann-sponsor",
    name: "Breann",
    role: "Sponsor",
    quote:
      "Being a sponsor humbles me. It takes my eyes off myself for a moment and allows me to do what I can to help another's life journey.",
    story:
      "Being a sponsor humbles me. It takes my eyes off myself for a moment and allows me to do what I can to help another's life journey. Even if it's a small portion, it's a chance to be bigger than myself.",
    image: photos.hillsideWave,
    focus: "learning",
  },
  {
    slug: "zachary-van-brunt-marie-ange",
    name: "Zachary Van Brunt",
    role: "Sponsor",
    quote: "What were the odds that out of a village full of children I would pick Marie's little sister?",
    story:
      "In 2021 my husband and I went on our first missions trip to Rwanda, Africa. One of the outreaches we did was visit the CMP school, where I met the sweetest little girl. When we arrived all the kids greeted us and walked us to the school. Once we made it to the classroom all the children took their seats. One child at the back of the room stood out to me and I knew I was to sponsor her. Marie was only 5 years old and her smile was the most contagious.\n\nLittle did I know the Lord would allow us to return in 2022 and see our sweet sponsor child again. When we got to the school we were greeted by many from the village, including some of the team's sponsor children. Marie came up and I hardly recognised her, she had grown so much in the year since we had been there. All our sponsor kids went with us to distribute clothes and shoes. While we were distributing, a little girl in the cutest little ladybug outfit kept catching my attention. I asked if she had a sponsor and they said no. So my husband and I wanted to sponsor Marie as well as Kevin.\n\nAfter we handed out clothes and shoes to the people of the village and played a balloon game with the kids, we went back to the school with the students and got to spend time with our sponsor kids. It then came to my knowledge that Kevin and Marie were sisters. What were the odds that out of a village full of children I would pick Marie's little sister? They dismissed the students for the day and Kevin and Marie left, but to my surprise they came back and I got to meet their mom and baby sister. Their mom was so kind and prayed over us.\n\nIt was truly an amazing experience. I'm so grateful to be a part of this amazing family. God is so good!",
    image: photos.sponsorVisit,
    focus: "learning",
  },
  {
    slug: "zachary-van-brunt-kevin",
    name: "Zachary Van Brunt",
    role: "Sponsor",
    quote:
      "He had been burned by boiling water and was in a lot of pain. He had no sponsor, so I said I would like to sponsor him and pay what was needed to get him to the doctor.",
    story:
      "There was a little boy that I noticed who was limping and couldn't keep up with the other children. He had been burned by boiling water and was in a lot of pain. We found out that he did not have a sponsor and I told them I would like to sponsor him and pay what was needed to get him to the doctor.",
    image: photos.newSandals,
    focus: "learning",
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
