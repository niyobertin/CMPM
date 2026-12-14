import { siteConfig } from "@/config/site";

export type LegalSection = { heading: string; paragraphs: string[] };
export type LegalDocument = { title: string; intro: string; updated: string; sections: LegalSection[] };

const contactLine = `Write to ${siteConfig.email} or call ${siteConfig.phone}.`;

/**
 * Plain-language policies that describe what the platform actually does (card gifts through Stripe,
 * mobile money through Paypack, receipts by email). English only for now.
 * TODO(client): the Ministry's legal adviser should review these before launch (see docs/legal-pages.md).
 */
export const legalDocuments = {
  privacy: {
    title: "Privacy policy",
    intro: "How Comfort My People International collects, uses and protects your information when you give, sponsor a child or contact us.",
    updated: "December 2026",
    sections: [
      {
        heading: "What we collect",
        paragraphs: [
          "When you give: your name, email address, phone number (for mobile money), the amount, and the purpose you chose. Organisations may also give an organisation name.",
          "When you sponsor a child or create a sponsor account: your name, email address and the children you support.",
          "When you write to us or subscribe: your name, email address and your message.",
        ],
      },
      {
        heading: "What we never see",
        paragraphs: [
          "Card details are entered on the payment provider's own secure page. They never reach our website or our servers.",
          "Mobile money PINs are entered on your phone and never shared with us.",
        ],
      },
      {
        heading: "How we use it",
        paragraphs: [
          "To process your gift, send your receipt, and keep our financial records accurate.",
          "To send updates about the children and projects you support, and to answer your messages.",
          "You can give anonymously: your name is then hidden in public lists, though we keep your details privately to issue your receipt.",
        ],
      },
      {
        heading: "Who we share it with",
        paragraphs: [
          "Payment providers (Stripe for cards, Paypack for MTN and Airtel mobile money) receive what they need to take your payment. Our email provider delivers our messages.",
          "We do not sell your information or give it to advertisers.",
        ],
      },
      {
        heading: "Children's information",
        paragraphs: [
          "We publish only what the child's guardian has agreed to, and only a first name, class and area. Full records stay with our sponsorship staff.",
        ],
      },
      {
        heading: "Your choices",
        paragraphs: [
          "You can ask to see, correct or delete your information, and you can unsubscribe from our newsletter at any time with the link in every email. Financial records must be kept for the period the law requires.",
          contactLine,
        ],
      },
    ],
  },
  terms: {
    title: "Terms of use",
    intro: "The rules for using this website and giving through it.",
    updated: "December 2026",
    sections: [
      {
        heading: "Using the website",
        paragraphs: [
          "This website is run by Comfort My People International. By using it you agree to these terms. Please use it lawfully and do not try to disrupt it or access areas meant for staff.",
        ],
      },
      {
        heading: "Giving",
        paragraphs: [
          "Gifts are voluntary. Card gifts are shown in US dollars; mobile money gifts are charged in Rwandan francs at the exchange rate shown when you give.",
          "A gift is confirmed only when your payment provider confirms it. You will see a receipt on screen and by email once it is.",
          "Gifts for a specific child or project are used for that purpose. If a need is fully met or can no longer be served, we use the gift for the closest similar need and tell you.",
        ],
      },
      {
        heading: "Sponsor accounts",
        paragraphs: [
          "Keep your sign-in details private. You are responsible for activity on your account. Messages to children are read by our staff before they are delivered.",
        ],
      },
      {
        heading: "Content",
        paragraphs: [
          "Photos, text and the logo belong to Comfort My People International or are used with permission. Please ask before reusing them.",
        ],
      },
      {
        heading: "Changes and contact",
        paragraphs: ["We may update these terms; the date at the top shows the latest version.", contactLine],
      },
    ],
  },
  refunds: {
    title: "Refund policy",
    intro: "What happens if a gift was made by mistake or something went wrong with a payment.",
    updated: "December 2026",
    sections: [
      {
        heading: "Payments that failed",
        paragraphs: [
          "If a payment fails, is declined or is cancelled before you approve it, no money is taken. If you were charged but see a failed message, contact us with your reference number and we will check with the payment provider.",
        ],
      },
      {
        heading: "Gifts made by mistake",
        paragraphs: [
          "If you gave the wrong amount, gave twice, or gave by mistake, contact us within 30 days with your reference number (it looks like CMP-261208-ABCDE). We will review every request and refund genuine mistakes to the original payment method.",
        ],
      },
      {
        heading: "How long it takes",
        paragraphs: [
          "Once a refund is approved, card refunds usually reach your account in 5 to 10 business days. Mobile money refunds are sent back to the number that paid.",
        ],
      },
      {
        heading: "Gifts already used",
        paragraphs: [
          "Money that has already been spent on a child's school fees or a project cannot be recovered, so we may not be able to refund long after the gift was made.",
        ],
      },
      { heading: "How to ask", paragraphs: [contactLine] },
    ],
  },
} satisfies Record<string, LegalDocument>;

export type LegalKey = keyof typeof legalDocuments;
