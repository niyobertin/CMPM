/**
 * Organisation facts shown across the site.
 * Source: comfortmypeopleglobal.com. TODO(api): move to admin Settings.
 */
export const siteConfig = {
  name: "Comfort My People International",
  shortName: "CMP International",
  url: "https://comfortmypeopleglobal.com",
  /** Comfort My People International logo (from comfortmypeople.org), white background made transparent. */
  logo: "/brand/cmpi-logo.png",
  /** Same logo in white, for dark backgrounds (footer, dashboard sidebar). */
  logoLight: "/brand/cmpi-logo-light.png",
  logoSize: { width: 654, height: 158 },
  /** The logo without its last word ("INTERNATIONAL"), so the Ministry version can set its own wording as text. */
  mark: "/brand/cmp-mark.png",
  markLight: "/brand/cmp-mark-light.png",
  markSize: { width: 654, height: 119 },
  charityNote: "Comfort My People Global · US 501(c)(3) public charity · EIN 83-1544513",
  // From comfortmypeople.org; confirm with the ministry before launch.
  usOffice: "1041 2nd St, Mid America Industrial Park, Pryor, OK 74361, USA",
  email: "tisha.boney2017@gmail.com",
  phone: "(918) 864-2924",
  /** Existing card gateway — kept unchanged per contract. */
  // TODO(client): add the ministry's social page URLs; empty ones are hidden.
  socials: {
    facebook: "",
    youtube: "",
    instagram: "",
  },
} as const;
