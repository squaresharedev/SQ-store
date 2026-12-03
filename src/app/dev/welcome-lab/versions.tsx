"use client";

import type { ReactNode } from "react";
import { TermsSummary } from "@/components/legal/TermsSummary";
import { WelcomeHero } from "@/components/onboarding/WelcomeVisuals";
import type { LabFit } from "../lab-kit/state";
import { AnyWebsiteHero } from "./heroes/AnyWebsiteHero";
import { EverywhereHero } from "./heroes/EverywhereHero";
import { PhoneHero } from "./heroes/PhoneHero";
import { PosterHero } from "./heroes/PosterHero";
import { WallHero } from "./heroes/WallHero";
import type { LabSlide } from "./SlidePreview";
import { TermsCards } from "./terms/TermsCards";
import { TermsIconGrid } from "./terms/TermsIconGrid";
import { TermsTabs } from "./terms/TermsTabs";

/** A version of one of the welcome flow's slides, as the lab lists it. */
export type LabVersion = {
  /** What it is called in the lab and its links: H1 to H6, T1 to T4. */
  tag: string;
  slide: LabSlide;
  name: string;
  note: string;
  fit: LabFit;
  /** The one the flow uses now. */
  shipped?: boolean;
  render: () => ReactNode;
};

export const HERO_VERSIONS: readonly LabVersion[] = [
  {
    tag: "H1",
    slide: "welcome",
    name: "Three acts",
    shipped: true,
    fit: "on-brand",
    note: "Design, share, sell as one cursor-driven story: a storefront fills, a product's page opens out of its tile, its link is copied, it is bought.",
    render: () => <WelcomeHero />,
  },
  {
    tag: "H2",
    slide: "welcome",
    name: "Any website, a store",
    fit: "on-brand",
    note: "The marketing site's headline as a story: a store block materialises out of pixels on the seller's own site, a buyer checks out in Square Share's black sheet, paid.",
    render: () => <AnyWebsiteHero />,
  },
  {
    tag: "H3",
    slide: "welcome",
    name: "One link, everywhere",
    fit: "on-brand",
    note: "The product's page in the middle and lines out to a chat, a bio, a website and a real QR code; the orders come back down them and the total climbs.",
    render: () => <EverywhereHero />,
  },
  {
    tag: "H4",
    slide: "welcome",
    name: "In the buyer's hands",
    fit: "stretch",
    note: "The buyer's side: the link lands in a chat on a phone, a tap opens the page, Buy now, the checkout sheet, thanks; the seller's order lands beside it. Familiar SaaS framing.",
    render: () => <PhoneHero />,
  },
  {
    tag: "H5",
    slide: "welcome",
    name: "Poster",
    fit: "on-brand",
    note: "No interface: the three words huge in display type, lighting up until the slogan stands, beside products landing, one lifting out with its link, an order. Fitted to the longest word in each language. Before it ships, the dashboard needs Space Grotesk's Latin Extended half: today Ě, Ę and Ľ fall back to another face.",
    render: () => <PosterHero />,
  },
  {
    tag: "H6",
    slide: "welcome",
    name: "Product wall",
    fit: "stretch",
    note: "Ambient: a wall of products drifting behind, three products bought in turn in front, orders stacking with only the newest purple, the total climbing. The busiest of the six.",
    render: () => <WallHero />,
  },
];

export const TERMS_VERSIONS: readonly LabVersion[] = [
  {
    tag: "T1",
    slide: "terms",
    name: "Icon rows",
    shipped: true,
    fit: "on-brand",
    note: "One row per section, opening one at a time, the full Terms as the last row. Eight lines to take in; the longest it gets is one section open.",
    render: () => <TermsSummary variant="sections" />,
  },
  {
    tag: "T2",
    slide: "terms",
    name: "Icon grid",
    fit: "on-brand",
    note: "Eight tiles (two rows in the dialog, four on a phone); a tile opens its points in one panel under the grid. The shortest at rest.",
    render: () => <TermsIconGrid />,
  },
  {
    tag: "T3",
    slide: "terms",
    name: "Side tabs",
    fit: "on-brand",
    note: "Sections listed down the side, the chosen one's points beside them, a box of fixed height. Real tabs, so arrow keys move through them. On a phone the list becomes a row of icons above the points.",
    render: () => <TermsTabs />,
  },
  {
    tag: "T4",
    slide: "terms",
    name: "One card at a time",
    fit: "stretch",
    note: "Each section a big card with back, next and a square per section. The calmest to look at, but the most clicks to read it all, and only one section is ever in view.",
    render: () => <TermsCards />,
  },
];

export const ALL_VERSIONS = [...HERO_VERSIONS, ...TERMS_VERSIONS];
