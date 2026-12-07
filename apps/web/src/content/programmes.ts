import { photos } from "./photos";
import type { FocusArea, Programme } from "./types";

// TODO(api): replace with GET /api/v1/programmes?locale=
const programmes: Programme[] = [
  {
    slug: "safe-homes",
    focus: "shelter",
    title: "Safe Homes",
    summary: "Rebuilding crumbling mud houses into strong, dignified homes for vulnerable families.",
    body: [
      "We all dream of having a home of our own — a place where we feel safe. Nobody should have to worry whether their house will crumble during the next rainy season.",
      "Working with local builders and our partners in Rwanda, we replace failing mud-and-stick houses with solid homes, roofed with metal sheets and finished with plastered walls.",
      "Each new home is dedicated with the family and their neighbours, and many also receive a rainwater tank so the roof that keeps them dry also gives them clean water.",
    ],
    image: photos.newHouseFamily,
    gallery: [photos.oldHouse, photos.houseFrame, photos.plastering, photos.newHouse, photos.dedication, photos.familyOutside],
    location: "Rural Rwanda",
    status: "ongoing",
  },
  {
    slug: "clean-water",
    focus: "water",
    title: "Clean Water Access",
    summary: "Rainwater catchment systems for homes and schools so families have water close by.",
    body: [
      "In many rural areas women and children spend hours each day carrying water. We install gutters and storage tanks that capture the rain falling on roofs of homes and schools.",
      "A single 2,500-litre tank means water for cooking, cleaning and handwashing right at the door — and more time for school, work and family.",
    ],
    image: photos.waterTanks,
    gallery: [photos.waterInstall, photos.waterGutter, photos.waterLadder, photos.waterYard],
    location: "Homes and schools across Rwanda",
    status: "ongoing",
  },
  {
    slug: "solar-light",
    focus: "light",
    title: "Solar Light Initiative",
    summary: "Affordable off-grid solar kits that bring safe, clean light to homes after dark.",
    body: [
      "Many rural homes are still off the grid and rely on kerosene or candles. Our solar projects provide affordable, off-grid electricity to homes.",
      "Families receive a solar kit and hands-on training, giving children time to study at night and parents a safer home and a way to charge their phones.",
    ],
    image: photos.solarGroup,
    gallery: [photos.solarDistribution, photos.solarTraining, photos.solarKitHome, photos.solarKitShow, photos.solarBoxes, photos.solarCrowd],
    location: "Off-grid villages in Rwanda",
    status: "ongoing",
  },
  {
    slug: "learning-support",
    focus: "learning",
    title: "Learning Support",
    summary: "Helping children stay in school with materials, mentoring and student sponsorship.",
    body: [
      "Education is the key to a child's future. We support children with school materials, uniforms and fees, and through one-to-one sponsorship.",
      "Sponsors walk with a student through the school year and receive updates on their progress.",
    ],
    image: photos.learningClass,
    gallery: [photos.learningGroup, photos.childrenOutside, photos.childrenGathering],
    location: "Schools and communities in Rwanda",
    status: "ongoing",
  },
];

export async function getProgrammes(): Promise<Programme[]> {
  return programmes;
}

export async function getProgramme(slug: string): Promise<Programme | undefined> {
  return programmes.find((programme) => programme.slug === slug);
}

export async function getProgrammeByFocus(focus: FocusArea): Promise<Programme | undefined> {
  return programmes.find((programme) => programme.focus === focus);
}
