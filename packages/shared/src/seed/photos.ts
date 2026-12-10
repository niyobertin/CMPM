import type { Photo } from "../content-types";

const dir = "/images/ministry";
/** Photos published on comfortmypeople.org, served from its image CDN. */
const cmpi = "https://images.squarespace-cdn.com/content/v1/6168b4ea5b4fe937792aa04d";

/** Ministry photos: outreach (2026), programme work, and comfortmypeople.org. */
export const photos = {
  // Community and outreach
  childrenGathering: { src: `${cmpi}/1634257460497-0ZXEVGKW9Z9CS95NL31N/FF960FEF-28F6-4CB2-8E62-F1CDF8DF8EE3_1_201_a.jpeg`, alt: "Children and visitors gathered together in a Rwandan village" },
  crowdHills: { src: `${cmpi}/1640642683419-N0ZT6NMYQJ4NNB0HCXG8/FD1CA3EE-4908-4324-9F25-98DB199E5DCA_1_105_c.jpeg`, alt: "A village gathered outdoors to welcome visitors" },
  missionCrowd: { src: `${cmpi}/1658374110764-Z0ZLHFZSJXH92LDYN8U7/DSC_9810.JPG`, alt: "Families receiving food during a village outreach" },
  communityMeeting: { src: `${dir}/outreach-crowd.jpg`, alt: "Families seated together at a food distribution outside a school" },
  mothersAndChildren: { src: `${dir}/women-gathered.jpg`, alt: "Women and children gathered for a community visit" },
  crowdCelebrating: { src: `${dir}/dancing.jpg`, alt: "Villagers dancing and celebrating together" },
  greetingChildren: { src: `${dir}/visit-greeting.jpg`, alt: "A visitor greeting children on a hillside path" },
  villageWelcome: { src: `${dir}/village-welcome.jpg`, alt: "Visitors welcomed by villagers outside their homes" },
  villageVisit: { src: `${dir}/village-visit.jpg`, alt: "The outreach team walking through a village" },
  hillsCelebration: { src: `${dir}/hills-celebration.jpg`, alt: "A visitor celebrating with children above the hills" },
  visitorBaby: { src: `${dir}/visitor-baby.jpg`, alt: "A visitor holding a baby during an outreach" },
  motherAndBaby: { src: `${cmpi}/d685fd1d-4e18-43b7-8dbf-eb1959831c71/IMG_3776.jpg`, alt: "A visitor sitting with a mother and her baby" },
  christmasChildren: { src: `${dir}/christmas-children.jpg`, alt: "Children in Christmas hats at a ministry celebration" },
  // Evangelism and food outreach
  foodSacks: { src: `${dir}/food-sacks.jpg`, alt: "Sacks of flour ready for families at an outreach" },
  foodGift: { src: `${dir}/food-gift.jpg`, alt: "A visitor handing a sack of flour to an elderly woman" },
  foodJoy: { src: `${dir}/food-joy.jpg`, alt: "Women smiling with the flour they received" },
  outreachTeam: { src: `${dir}/outreach-team.jpg`, alt: "The outreach team with community members" },
  carryingFood: { src: `${cmpi}/aff4192f-7421-430d-bb07-3def047986c4/IMG_1806.jpg`, alt: "Volunteers carrying sacks of food up a path" },
  shoesGift: { src: `${cmpi}/f9bac1b3-c81e-4bf9-82d0-80db1fe87b0c/IMG_1810.jpg`, alt: "A volunteer fitting a child with new shoes" },
  // Sponsorship and learning
  sponsorClass: { src: `${cmpi}/1640903817177-ICEIG9T3EPCY07MQ95DQ/DSC_7699.JPG`, alt: "Sponsored children in their classroom" },
  childrenPlaying: { src: `${cmpi}/17d95506-355a-49a2-9615-d0d6b9d8b0a1/IMG_1681.jpg`, alt: "Children playing together in the school yard" },
  bertin: { src: `${cmpi}/1658357668338-YEJPTIHYRCPHYBFTPME2/acf5376e-e970-4114-8b83-7368a3ce1059.JPG`, alt: "Bertin with his family and the gifts they received" },
  bertinSponsor: { src: `${cmpi}/1658357841241-KC1XE2ZXYTG59X69LKJX/IMG_4209.jpg`, alt: "Bertin standing with his sponsor" },
  bertinSmile: { src: `${cmpi}/1658372214044-IYFC2OKVA5V5GJJRB4FJ/IMG_3262.jpg`, alt: "Bertin smiling beside his sponsor" },
  bertinFamily: { src: `${cmpi}/1658367648780-NNNV42L5S1NL7ELQGN8S/IMG_4191.jpg`, alt: "Bertin and his family with visitors" },
  outreachMothers: { src: `${cmpi}/6ab0f5d3-5734-468f-a2bf-f4d7abc6824e/IMG_1452.jpg`, alt: "Mothers and babies gathered for an outreach" },
  foodDelivery: { src: `${cmpi}/283a70d4-63ec-4062-bc0f-200ea28eb13c/IMG_0049.JPG`, alt: "Volunteers carrying food along a village road" },
  newSandals: { src: `${cmpi}/5a71f7b8-7c6e-4a1f-8fb3-e44cbd029173/IMG_0004.JPG`, alt: "A volunteer sitting with a boy in his new sandals" },
  sisterCarrying: { src: `${cmpi}/44ac0e99-2a00-45d7-8eb3-a876cce10cf6/IMG_3726.jpg`, alt: "A girl carrying her little sibling on her back" },
  sponsorVisit: { src: `${cmpi}/5c6fc285-35e2-4880-8f7a-f5e7a08614ab/IMG_1632.jpg`, alt: "A sponsor hugging a child during a visit" },
  learningClass: { src: `${dir}/learning_2.jpg`, alt: "Children learning with notebooks outdoors" },
  learningGroup: { src: `${dir}/learning_3.jpg`, alt: "Children studying together under the trees" },
  // Shelter
  oldHouse: { src: `${dir}/home_build_2019_1.jpg`, alt: "A damaged mud house before rebuilding" },
  houseFrame: { src: `${dir}/home_build_7.jpg`, alt: "The wooden frame of a new house under construction" },
  plastering: { src: `${dir}/home_build_9.jpg`, alt: "Builders plastering the walls of a new home" },
  newHouse: { src: `${dir}/home_build_6.jpg`, alt: "A finished house with a metal roof" },
  newHouseFamily: { src: `${dir}/home_build_8.jpg`, alt: "A family waving in front of their new home" },
  dedication: { src: `${dir}/home_build_5.jpg`, alt: "Guests and family at a house dedication" },
  familyOutside: { src: `${dir}/home_build_10.jpg`, alt: "A family standing outside their home" },
  childrenOutside: { src: `${dir}/home_build_11.jpg`, alt: "Children standing in front of a house" },
  // Water
  waterInstall: { src: `${dir}/water_1.jpg`, alt: "Volunteers preparing a rainwater collection system" },
  waterGutter: { src: `${dir}/water_2.jpg`, alt: "Fitting a gutter to collect rainwater" },
  waterYard: { src: `${dir}/water_3.jpg`, alt: "A home ready for its new water tank" },
  waterLadder: { src: `${dir}/water_4.jpg`, alt: "A volunteer on a ladder installing a gutter" },
  waterTanks: { src: `${dir}/water_5.jpg`, alt: "Blue rainwater storage tanks beside a house" },
  // Light
  solarKitHome: { src: `${dir}/solar_1.jpg`, alt: "A family receiving a solar light kit at home" },
  solarKitShow: { src: `${dir}/solar_2.jpg`, alt: "A man showing a solar kit inside a home" },
  solarTraining: { src: `${dir}/solar_4.jpg`, alt: "Training families to use their solar kits" },
  solarDistribution: { src: `${dir}/solar_5.jpg`, alt: "Families seated outdoors receiving solar kits" },
  solarGroup: { src: `${dir}/solar_8.jpg`, alt: "Families holding their new solar kits" },
  solarCrowd: { src: `${dir}/solar_7.jpg`, alt: "A community event for solar kit distribution" },
  solarBoxes: { src: `${dir}/solar_6.jpg`, alt: "Solar kits stacked ready for distribution" },
  // People
  kampire: { src: `${dir}/small_home_testimonial.png`, alt: "Kampire Thaciana with her family" },
  maria: { src: `${dir}/small_maria_testimonial.png`, alt: "Maria Mukadepite with her children" },
  willy: { src: `${cmpi}/1658413299176-BM9GEIUK10WAZHYPU0L4/IMG-20211019-WA0002.jpg`, alt: "Willy Rumenera" },
  davis: { src: `${cmpi}/1658413325726-KLHTLDNGGBNJ99XVK1PT/IMG_4941.jpg`, alt: "Davis Mulz" },
  tisha: { src: `${cmpi}/1658413456186-Y3WMZTZWUAS0WMTA6CY5/IMG_8217.jpg`, alt: "Tisha Boney" },
  shelby: { src: `${cmpi}/1642193595484-Y3FE8OA6654WVNEATN72/IMG_8224.jpg`, alt: "Shelby Van Brunt" },
} satisfies Record<string, Photo>;
