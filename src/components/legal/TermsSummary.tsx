"use client";

import { useId, useRef, useState, type ComponentProps } from "react";
import {
  Ban,
  ChevronDown,
  CreditCard,
  ExternalLink,
  FileText,
  Handshake,
  Images,
  Scale,
  Store,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  focusRingInsetClass,
  helpTextClass,
  infoTextClass,
  inlineLinkClass,
  transitionClass,
} from "@/components/ui/control-styles";
import { ENTER } from "@/components/ui/motion-tokens";
import { iconTileClass } from "@/components/ui/surface-styles";
import { formatLongCalendarDate } from "@/lib/format/calendar";
import { LEGAL_LINKS } from "@/lib/legal/links";
import {
  TERMS_LAST_UPDATED,
  TERMS_SUMMARY,
  type TermsSummarySectionId,
} from "@/lib/legal/terms-summary";
import { LATEST_TERMS_VERSION, termsVersionUrl } from "@/lib/legal/terms-versions";
import { cn } from "@/lib/utils";

/**
 * The short version of the Terms of Service, with the full Terms one click
 * away. Two layouts of the same words, in the same order:
 *
 *  - `scroll` (Settings › Legal): every section open in a scroll box, the full
 *    Terms linked above it and again at its end.
 *  - `sections` (the welcome flow): one row per section, an icon and its
 *    heading, opening one at a time. Seven short lines to take in instead of
 *    a wall of text, with the full Terms as the last row.
 *
 * Agreeing is never held back until anything has been read: a seller reads as
 * much as they choose, and the agreement records which version was on screen
 * either way.
 */
export function TermsSummary({
  className,
  variant = "scroll",
}: {
  className?: string;
  variant?: "scroll" | "sections";
}) {
  return variant === "sections" ? (
    <TermsSections className={className} />
  ) : (
    <TermsScroll className={className} />
  );
}

/** One section's points, as each layout lists them. */
export const pointsListClass =
  "flex list-disc flex-col gap-1.5 pl-4 font-inter text-sm leading-relaxed text-muted-foreground marker:text-border";

/** What each section is about, at a glance. */
export const SECTION_ICON: Record<TermsSummarySectionId, LucideIcon> = {
  parties: Handshake,
  account: UserRound,
  selling: Store,
  payments: CreditCard,
  notAllowed: Ban,
  content: Images,
  liability: Scale,
};

/** A link out to the full Terms or the Privacy Policy, in a new tab. */
export function LegalLink({ className, ...link }: ComponentProps<"a"> & { href: string }) {
  return (
    <a target="_blank" rel="noopener noreferrer" className={className ?? inlineLinkClass} {...link} />
  );
}

/** "This summary is here to help you read them. What you agree to is the full
 *  Terms and Privacy Policy", with both linked. */
export function SummaryCaveat({ className }: { className: string }) {
  const t = useTranslations("Settings.legal.termsSummary");
  return (
    <p className={className}>
      {t.rich("footer", {
        terms: (chunks) => <LegalLink href={termsVersionUrl(LATEST_TERMS_VERSION)}>{chunks}</LegalLink>,
        privacy: (chunks) => <LegalLink href={LEGAL_LINKS.privacy.href}>{chunks}</LegalLink>,
      })}
    </p>
  );
}

/**
 * Settings › Legal: everything open in a scroll box. The box is a focusable
 * region so a keyboard can scroll it (and axe's scrollable-region-focusable
 * holds).
 */
function TermsScroll({ className }: { className?: string }) {
  const t = useTranslations("Settings.legal.termsSummary");
  const tKey = useTranslations();
  const locale = useLocale();

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <p className={helpTextClass}>
        {t("intro", { date: formatLongCalendarDate(TERMS_LAST_UPDATED, locale) })}{" "}
        <LegalLink
          href={termsVersionUrl(LATEST_TERMS_VERSION)}
          className={cn(inlineLinkClass, "inline-flex items-center gap-1")}
          data-terms-full-link
        >
          {t("fullTermsLink")}
          <ExternalLink className="size-3.5 shrink-0" aria-hidden />
          <span className="sr-only">{t("opensInNewTab")}</span>
        </LegalLink>
      </p>

      <div
        role="region"
        aria-label={t("regionLabel")}
        tabIndex={0}
        data-terms-summary
        className={cn(
          "max-h-72 overflow-y-auto overscroll-contain border border-border px-4 py-3",
          focusRingInsetClass,
        )}
      >
        <div className="flex flex-col gap-4">
          {TERMS_SUMMARY.map((section) => (
            <section key={section.id} className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-foreground">{tKey(section.heading)}</h3>
              <ul className={pointsListClass}>
                {section.points.map((point) => (
                  <li key={point}>{tKey(point)}</li>
                ))}
              </ul>
            </section>
          ))}
          <SummaryCaveat className="border-t border-border pt-3 font-inter text-sm leading-relaxed text-foreground" />
        </div>
      </div>
    </div>
  );
}

/** A section's points, shut and open. */
const PANEL_SHUT = { height: 0, opacity: 0 };
const PANEL_OPEN = { height: "auto", opacity: 1 };

/** A row of the sections layout: an icon tile, the words, and what is at the end. */
const sectionRowClass = cn(
  "flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent",
  transitionClass,
  focusRingInsetClass,
);

/**
 * The welcome flow: one row per section, opening one at a time (the accordion
 * pattern: a heading holding a button that says whether it is expanded). An
 * open section's points sit beside a large, faint copy of its icon, the
 * marketing site's watermark (docs/cool-design.md §9).
 */
function TermsSections({ className }: { className?: string }) {
  const t = useTranslations("Settings.legal.termsSummary");
  const tKey = useTranslations();
  const reducedMotion = useReducedMotion();
  const baseId = useId();
  const [open, setOpen] = useState<TermsSummarySectionId | null>(null);
  const sections = useRef<Partial<Record<TermsSummarySectionId, HTMLElement | null>>>({});

  // A section opened near the bottom of the dialog brings its points into
  // view, as far as it needs to and no further.
  const reveal = (id: TermsSummarySectionId) =>
    sections.current[id]?.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });

  const toggle = (id: TermsSummarySectionId) => {
    const opening = open !== id;
    setOpen(opening ? id : null);
    // Without the animation there is no "finished opening" to wait for.
    if (opening && reducedMotion) requestAnimationFrame(() => reveal(id));
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div
        role="region"
        aria-label={t("regionLabel")}
        data-terms-summary
        className="flex flex-col divide-y divide-border border border-border"
      >
        {TERMS_SUMMARY.map((section) => {
          const Icon = SECTION_ICON[section.id];
          const expanded = open === section.id;
          const panelId = `${baseId}-${section.id}`;
          return (
            <section
              key={section.id}
              ref={(node) => {
                sections.current[section.id] = node;
              }}
              data-terms-section={section.id}
            >
              <h3>
                <button
                  type="button"
                  aria-expanded={expanded}
                  // Only while the panel exists: a reference to nothing is an error.
                  aria-controls={expanded ? panelId : undefined}
                  onClick={() => toggle(section.id)}
                  className={sectionRowClass}
                >
                  <span
                    className={cn(
                      iconTileClass,
                      "size-8",
                      transitionClass,
                      expanded && "bg-primary text-primary-foreground",
                    )}
                  >
                    <Icon className="size-4" strokeWidth={2} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium text-foreground">
                    {tKey(section.heading)}
                  </span>
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-base ease-standard motion-reduce:transition-none",
                      expanded && "rotate-180",
                    )}
                    strokeWidth={2}
                    aria-hidden
                  />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    key="points"
                    id={panelId}
                    className="relative overflow-hidden"
                    initial={reducedMotion ? false : PANEL_SHUT}
                    animate={PANEL_OPEN}
                    exit={reducedMotion ? undefined : PANEL_SHUT}
                    transition={ENTER}
                    // Once OPEN: a section closing as another opens must not
                    // pull the view back to itself.
                    onAnimationComplete={(done) => {
                      if (done === PANEL_OPEN) reveal(section.id);
                    }}
                  >
                    <Icon
                      className="pointer-events-none absolute -right-6 top-1/2 size-32 -translate-y-1/2 text-foreground/5"
                      strokeWidth={1.25}
                      aria-hidden
                    />
                    {/* Indented to the heading's words, past the icon tile. */}
                    <ul className={cn(pointsListClass, "relative pb-3 pl-14 pr-6")}>
                      {section.points.map((point) => (
                        <li key={point}>{tKey(point)}</li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
        {/* The full Terms, as the last row: what the summary stands in for. */}
        <FullTermsRow />
      </div>
      <SummaryCaveat className={infoTextClass} />
    </div>
  );
}

/** "Read the full Terms of Service" as a row of its own, an icon tile at its
 *  start and the new-tab arrow at its end: the last row of a summary laid out
 *  in rows. */
export function FullTermsRow({ className }: { className?: string }) {
  const t = useTranslations("Settings.legal.termsSummary");
  return (
    <LegalLink
      href={termsVersionUrl(LATEST_TERMS_VERSION)}
      className={cn(sectionRowClass, className)}
      data-terms-full-link
    >
      <span className={cn(iconTileClass, "size-8")}>
        <FileText className="size-4" strokeWidth={2} aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-sm font-medium text-foreground">
        {t("fullTermsLink")}
        <span className="sr-only">{t("opensInNewTab")}</span>
      </span>
      <ExternalLink className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden />
    </LegalLink>
  );
}
