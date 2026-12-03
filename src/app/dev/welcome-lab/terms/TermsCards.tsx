"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FullTermsRow, pointsListClass, SECTION_ICON, SummaryCaveat } from "@/components/legal/TermsSummary";
import { focusRingInsetClass, iconButtonClass, infoTextClass, transitionClass } from "@/components/ui/control-styles";
import { ENTER } from "@/components/ui/motion-tokens";
import { iconTileClass } from "@/components/ui/surface-styles";
import { TERMS_SUMMARY } from "@/lib/legal/terms-summary";
import { cn } from "@/lib/utils";

/**
 * THE TERMS AS CARDS: one section at a time, big, with its icon, heading and
 * points, and a way through them (back, next, or a square per section, the
 * current one in ink). Seven calm screens instead of one long one; agreeing
 * never waits for the last card.
 */

/** How far a card slides as the next one comes in (px). */
const SLIDE = 32;

export function TermsCards() {
  const tKey = useTranslations();
  const t = useTranslations("Settings.legal.termsSummary");
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const section = TERMS_SUMMARY[index];
  const Icon = SECTION_ICON[section.id];
  const total = TERMS_SUMMARY.length;

  const go = (next: number) => {
    setDirection(next > index ? 1 : -1);
    setIndex(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <div role="region" aria-label={t("regionLabel")} data-terms-summary className="border border-border">
        <div className="relative min-h-64 overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.section
              key={section.id}
              custom={direction}
              className="relative flex flex-col gap-3 p-5 pr-16"
              initial={reducedMotion ? false : { opacity: 0, x: direction * SLIDE }}
              animate={{ opacity: 1, x: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, x: -direction * SLIDE }}
              transition={ENTER}
              data-terms-section={section.id}
            >
              <Icon
                className="pointer-events-none absolute -right-8 top-6 size-40 text-foreground/5"
                strokeWidth={1.25}
                aria-hidden
              />
              <div className="relative flex items-center gap-3">
                <span className={cn(iconTileClass, "size-10 bg-primary text-primary-foreground")}>
                  <Icon className="size-5" strokeWidth={2} aria-hidden />
                </span>
                <span className="font-mono text-xs tracking-widest text-muted-foreground">
                  {index + 1} / {total}
                </span>
              </div>
              <h3 className="relative text-base font-semibold text-foreground">{tKey(section.heading)}</h3>
              <ul className={cn(pointsListClass, "relative")}>
                {section.points.map((point) => (
                  <li key={point}>{tKey(point)}</li>
                ))}
              </ul>
            </motion.section>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border px-3 py-2">
          <button
            type="button"
            className={cn(iconButtonClass, "disabled:pointer-events-none disabled:opacity-40")}
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label={tKey("Common.actions.back")}
          >
            <ChevronLeft className="size-4" strokeWidth={2} aria-hidden />
          </button>
          <div className="flex items-center">
            {TERMS_SUMMARY.map((candidate, at) => (
              <button
                key={candidate.id}
                type="button"
                onClick={() => go(at)}
                aria-label={tKey(candidate.heading)}
                aria-current={at === index ? "step" : undefined}
                className={cn("flex size-6 items-center justify-center", focusRingInsetClass)}
              >
                <span
                  className={cn(
                    "size-2",
                    transitionClass,
                    at === index ? "bg-foreground" : "bg-border hover:bg-muted-foreground",
                  )}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            className={cn(iconButtonClass, "disabled:pointer-events-none disabled:opacity-40")}
            onClick={() => go(index + 1)}
            disabled={index === total - 1}
            aria-label={tKey("Onboarding.welcome.nav.next")}
          >
            <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
          </button>
        </div>
        <FullTermsRow className="border-t border-border" />
      </div>
      <SummaryCaveat className={infoTextClass} />
    </div>
  );
}
