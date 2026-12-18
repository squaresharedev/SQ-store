"use client";

import type { ReactNode } from "react";
import { TermsSummary } from "@/components/legal/TermsSummary";
import type { LabFit } from "../lab-kit/state";
import { TermsCards } from "./terms/TermsCards";
import { TermsIconGrid } from "./terms/TermsIconGrid";
import { TermsTabs } from "./terms/TermsTabs";

/** A version of the welcome flow's Terms step, as the lab lists it. */
export type LabVersion = {
  /** What it is called in the lab and its links: T1 to T4. */
  tag: string;
  name: string;
  note: string;
  fit: LabFit;
  /** The one the flow uses now. */
  shipped?: boolean;
  render: () => ReactNode;
};

export const TERMS_VERSIONS: readonly LabVersion[] = [
  {
    tag: "T1",
    name: "Icon rows",
    shipped: true,
    fit: "on-brand",
    note: "One row per section, opening one at a time, the full Terms as the last row. Eight lines to take in; the longest it gets is one section open.",
    render: () => <TermsSummary variant="sections" />,
  },
  {
    tag: "T2",
    name: "Icon grid",
    fit: "on-brand",
    note: "Eight tiles (two rows in the dialog, four on a phone); a tile opens its points in one panel under the grid. The shortest at rest.",
    render: () => <TermsIconGrid />,
  },
  {
    tag: "T3",
    name: "Side tabs",
    fit: "on-brand",
    note: "Sections listed down the side, the chosen one's points beside them, a box of fixed height. Real tabs, so arrow keys move through them. On a phone the list becomes a row of icons above the points.",
    render: () => <TermsTabs />,
  },
  {
    tag: "T4",
    name: "One card at a time",
    fit: "stretch",
    note: "Each section a big card with back, next and a square per section. The calmest to look at, but the most clicks to read it all, and only one section is ever in view.",
    render: () => <TermsCards />,
  },
];

export const ALL_VERSIONS = TERMS_VERSIONS;
