"use client";

import { useId, useState } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LegalLink, pointsListClass, SECTION_ICON, SummaryCaveat } from "@/components/legal/TermsSummary";
import { focusRingInsetClass, infoTextClass, transitionClass } from "@/components/ui/control-styles";
import { ENTER, STEP_SWAP } from "@/components/ui/motion-tokens";
import { iconTileClass } from "@/components/ui/surface-styles";
import { TERMS_SUMMARY, type TermsSummarySectionId } from "@/lib/legal/terms-summary";
import { LATEST_TERMS_VERSION, termsVersionUrl } from "@/lib/legal/terms-versions";
import { cn } from "@/lib/utils";

/**
 * THE TERMS AS A GRID: every section a square tile, its icon over its
 * heading, four across in the dialog and two on a phone; the eighth tile is
 * the full Terms. Picking a tile opens its points in one panel under the grid,
 * so the step is eight tiles at a glance and never longer than one section.
 */

const tileClass = cn(
  "flex min-h-24 flex-col items-start justify-between gap-3 bg-popover p-3 text-left hover:bg-accent",
  transitionClass,
  focusRingInsetClass,
);

export function TermsIconGrid() {
  const t = useTranslations("Settings.legal.termsSummary");
  const tKey = useTranslations();
  const reducedMotion = useReducedMotion();
  const panelId = useId();
  const [open, setOpen] = useState<TermsSummarySectionId | null>(null);
  const section = TERMS_SUMMARY.find((candidate) => candidate.id === open);
  const OpenIcon = section ? SECTION_ICON[section.id] : null;

  return (
    <div className="@container flex flex-col gap-3">
      <div role="region" aria-label={t("regionLabel")} data-terms-summary className="border border-border">
        <div className="grid grid-cols-2 gap-px bg-border @md:grid-cols-4">
          {TERMS_SUMMARY.map((candidate) => {
            const Icon = SECTION_ICON[candidate.id];
            const expanded = open === candidate.id;
            return (
              <button
                key={candidate.id}
                type="button"
                aria-expanded={expanded}
                aria-controls={expanded ? panelId : undefined}
                onClick={() => setOpen(expanded ? null : candidate.id)}
                className={cn(tileClass, expanded && "bg-accent")}
                data-terms-section={candidate.id}
              >
                <span className={cn(iconTileClass, "size-8", transitionClass, expanded && "bg-primary text-primary-foreground")}>
                  <Icon className="size-4" strokeWidth={2} aria-hidden />
                </span>
                <span className="text-xs font-medium leading-snug text-foreground">{tKey(candidate.heading)}</span>
              </button>
            );
          })}
          <LegalLink href={termsVersionUrl(LATEST_TERMS_VERSION)} className={tileClass} data-terms-full-link>
            <span className={cn(iconTileClass, "size-8")}>
              <FileText className="size-4" strokeWidth={2} aria-hidden />
            </span>
            <span className="flex items-end gap-1.5 text-xs font-medium leading-snug text-foreground">
              <span>
                {t("fullTermsLink")}
                <span className="sr-only">{t("opensInNewTab")}</span>
              </span>
              <ExternalLink className="mb-0.5 size-3.5 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden />
            </span>
          </LegalLink>
        </div>

        <AnimatePresence initial={false}>
          {section && OpenIcon && (
            <motion.div
              key="panel"
              id={panelId}
              className="relative overflow-hidden border-t border-border"
              initial={reducedMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
              transition={ENTER}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={section.id}
                  className="relative flex flex-col gap-2 p-4 pr-16"
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reducedMotion ? undefined : { opacity: 0 }}
                  transition={STEP_SWAP}
                >
                  <OpenIcon
                    className="pointer-events-none absolute -right-6 top-1/2 size-32 -translate-y-1/2 text-foreground/5"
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
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <SummaryCaveat className={infoTextClass} />
    </div>
  );
}
