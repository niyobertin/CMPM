/**
 * Organisation facts shown across the site.
 * Source: comfortmypeopleglobal.com. TODO(api): move to admin Settings.
 */
export const siteConfig = {
  name: "Comfort My People Ministries",
  shortName: "CMP Ministries",
  url: "https://comfortmypeopleglobal.com",
  /** Wordmark from comfortmypeopleglobal.com, white background removed. */
  logo: "/brand/comfort-my-people-logo.png",
  /** Same wordmark with white lettering, for dark backgrounds (footer, dashboard sidebar). */
  logoLight: "/brand/comfort-my-people-logo-light.png",
  logoSize: { width: 439, height: 100 },
  charityNote: "Comfort My People Global · US 501(c)(3) public charity · EIN 83-1544513",
  // TODO(client): confirm the Rwanda office address, phone and email.
  usOffice: "1255 Hidalgo Dr, Laramie, WY 82072, USA",
  email: "",
  phone: "",
  /** Existing card gateway — kept unchanged per contract. */
  cardDonationUrl: "https://www.paypal.com/us/fundraiser/charity/3526118",
  // TODO(client): add the ministry's social page URLs; empty ones are hidden.
  socials: {
    facebook: "",
    youtube: "",
    instagram: "",
  },
} as const;
