"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FullTermsRow, pointsListClass, SECTION_ICON, SummaryCaveat } from "@/components/legal/TermsSummary";
import { focusRingInsetClass, infoTextClass, transitionClass } from "@/components/ui/control-styles";
import { STEP_SWAP } from "@/components/ui/motion-tokens";
import { iconTileClass } from "@/components/ui/surface-styles";
import { TERMS_SUMMARY, type TermsSummarySectionId } from "@/lib/legal/terms-summary";
import { cn } from "@/lib/utils";

/**
 * THE TERMS AS TABS: the sections listed down the side (icon and heading),
 * the chosen one's points beside them, in a box that never grows past one
 * section. Real tabs: arrow keys, Home and End move between them. On a phone
 * the list becomes a row of icons over the points, each named for a screen
 * reader.
 */

const IDS = TERMS_SUMMARY.map((section) => section.id);

/** Where an arrow key, Home or End moves the selection, or null for any other key. */
function nextIndex(key: string, index: number): number | null {
  if (key === "ArrowDown" || key === "ArrowRight") return (index + 1) % IDS.length;
  if (key === "ArrowUp" || key === "ArrowLeft") return (index - 1 + IDS.length) % IDS.length;
  if (key === "Home") return 0;
  if (key === "End") return IDS.length - 1;
  return null;
}

export function TermsTabs() {
  const t = useTranslations("Settings.legal.termsSummary");
  const tKey = useTranslations();
  const reducedMotion = useReducedMotion();
  const baseId = useId();
  const [selected, setSelected] = useState<TermsSummarySectionId>(IDS[0]);
  const tabs = useRef<Partial<Record<TermsSummarySectionId, HTMLButtonElement | null>>>({});
  const section = TERMS_SUMMARY.find((candidate) => candidate.id === selected) ?? TERMS_SUMMARY[0];
  const SelectedIcon = SECTION_ICON[section.id];

  const onKeyDown = (event: KeyboardEvent) => {
    const next = nextIndex(event.key, IDS.indexOf(selected));
    if (next === null) return;
    event.preventDefault();
    setSelected(IDS[next]);
    tabs.current[IDS[next]]?.focus();
  };

  return (
    <div className="@container flex flex-col gap-3">
      <div role="region" aria-label={t("regionLabel")} data-terms-summary className="border border-border">
        <div className="flex flex-col @md:flex-row">
          <div
            role="tablist"
            aria-label={t("regionLabel")}
            onKeyDown={onKeyDown}
            className="flex shrink-0 overflow-x-auto border-b border-border @md:w-52 @md:flex-col @md:border-b-0 @md:border-r"
          >
            {TERMS_SUMMARY.map((candidate) => {
              const Icon = SECTION_ICON[candidate.id];
              const on = candidate.id === selected;
              return (
                <button
                  key={candidate.id}
                  ref={(node) => {
                    tabs.current[candidate.id] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${candidate.id}`}
                  aria-selected={on}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setSelected(candidate.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-2.5 px-2.5 py-2 text-left hover:bg-accent",
                    transitionClass,
                    focusRingInsetClass,
                    on && "bg-accent",
                  )}
                  data-terms-section={candidate.id}
                >
                  <span className={cn(iconTileClass, "size-7", transitionClass, on && "bg-primary text-primary-foreground")}>
                    <Icon className="size-3.5" strokeWidth={2} aria-hidden />
                  </span>
                  <span className="sr-only text-xs font-medium leading-snug text-foreground @md:not-sr-only">
                    {tKey(candidate.heading)}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            id={`${baseId}-panel`}
            aria-labelledby={`${baseId}-tab-${section.id}`}
            tabIndex={0}
            className={cn("relative min-h-60 flex-1 overflow-hidden", focusRingInsetClass)}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={section.id}
                className="relative flex flex-col gap-2 p-4 pr-12"
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={STEP_SWAP}
              >
                <SelectedIcon
                  className="pointer-events-none absolute -bottom-6 -right-6 size-32 text-foreground/5"
                  strokeWidth={1.25}
                  aria-hidden
                />
                <h3 className="relative text-sm font-semibold text-foreground">{tKey(section.heading)}</h3>
                <ul className={cn(pointsListClass, "relative")}>
                  {section.points.map((point) => (
                    <li key={point}>{tKey(point)}</li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <FullTermsRow className="border-t border-border" />
      </div>
      <SummaryCaveat className={infoTextClass} />
    </div>
  );
}
