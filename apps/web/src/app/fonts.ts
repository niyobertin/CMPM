import { DM_Sans } from "next/font/google";

/** One family for headings and body keeps the download small on 3G. */
const dmSans = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-dm-sans", display: "swap" });

export const fontVariables = dmSans.variable;
