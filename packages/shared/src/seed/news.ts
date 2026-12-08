import { photos } from "./photos";
import type { NewsPost } from "../content-types";

/** Built-in articles: plain paragraphs and the date they were written. */
type NewsSeed = Omit<NewsPost, "bodyHtml" | "createdAt" | "updatedAt"> & { body: string[]; publishedAt: string };

// Sample posts built from the ministry's real projects. Loaded into the CMS by `pnpm db:seed`.
export const newsSeed: NewsSeed[] = [
  {
    slug: "rainwater-harvesting-for-stronger-communities",
    title: "Rainwater harvesting for stronger communities",
    excerpt: "How simple, practical water collection supports healthier homes and schools in Rwanda.",
    body: [
      "Access to clean, reliable water is an important need for families and schools across Rwanda. Rainwater harvesting is a practical way to collect and store rainwater from rooftops for everyday use, such as cleaning, cooking and handwashing.",
      "With proper collection, storage and care, rainwater can help households and schools have water when they need it. This supports better hygiene, a cleaner learning environment and greater resilience throughout the year.",
      "We work with communities to install rainwater harvesting systems and build local knowledge for simple, ongoing care and use.",
    ],
    publishedAt: "2026-11-20",
    image: photos.waterTanks,
    focus: "water",
    featured: true,
  },
  {
    slug: "creating-brighter-futures-through-learning",
    title: "Creating brighter futures through learning",
    excerpt: "How access to learning opportunities supports children and families.",
    body: [
      "Education opens doors. When children can stay in school, whole families benefit.",
      "Through school materials, uniforms and student sponsorship, we help children keep learning — and sponsors follow their progress term by term.",
    ],
    publishedAt: "2026-10-28",
    image: photos.learningClass,
    focus: "learning",
  },
  {
    slug: "bringing-clean-reliable-light-with-solar",
    title: "Bringing clean, reliable light with solar projects",
    excerpt: "Solar energy can power learning, health and safety in rural communities.",
    body: [
      "For families without electricity, nightfall means darkness, smoky kerosene lamps or expensive candles.",
      "Our solar kits give families clean light and a way to charge phones, and every household is trained to look after its system.",
    ],
    publishedAt: "2026-09-15",
    image: photos.solarDistribution,
    focus: "light",
  },
  {
    slug: "building-hope-together",
    title: "Building hope together",
    excerpt: "A look at our ongoing efforts to support families with shelter, water, light and learning.",
    body: [
      "Every home we build starts with listening. We meet the family, understand their situation and plan the work together with local builders.",
      "When the walls are plastered and the roof is on, neighbours gather to dedicate the house — a celebration of a family moving from surviving to thriving.",
    ],
    publishedAt: "2026-08-02",
    image: photos.dedication,
    focus: "shelter",
  },
];
