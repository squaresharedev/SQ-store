"use client";

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "motion/react";
import { ShoppingBag } from "lucide-react";
import { HERO_PRICE } from "@/components/onboarding/WelcomeVisuals";
import { DURATION, EASE_ENTRANCE, POP } from "@/components/ui/motion-tokens";
import { aimWithin, type StoryPoint } from "@/components/ui/story-motion";
import { formatPriceShort } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * What the lab's welcome pictures share. Lab only: positions are artboard px
 * written inline (the artboard is WelcomeStage's 520 by 248), and raw values
 * are allowed; a version that is picked moves into components/onboarding and
 * onto tokens there.
 */

/** How many times a version plays before it rests on its last frame. */
export const LOOPS = 2;

/** A deterministic 0 to 1 for `seed`: "random" that is the same on every load
 *  (docs/cool-design.md §10.4). */
export function hash01(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** A price in the viewer's locale, in the hero's currency. */
export function usePrice(amount: number = HERO_PRICE.amount) {
  const locale = useLocale();
  return formatPriceShort(amount, HERO_PRICE.currency, locale);
}

/** The point a cursor heads for: on the node behind `target`, measured on the
 *  artboard, or `rest` while there is none. Re-measured on every beat. */
export function useAim(
  artboardRef: RefObject<HTMLDivElement | null>,
  target: RefObject<HTMLElement | null> | null,
  rest: StoryPoint,
  beats: number,
) {
  const [aim, setAim] = useState(rest);
  useLayoutEffect(() => {
    const artboard = artboardRef.current;
    const node = target?.current;
    setAim(artboard && node ? aimWithin(node, artboard) : rest);
  }, [artboardRef, target, rest, beats]);
  return aim;
}

/** An order landing: a dark card, an acid square, "New order" and the amount.
 *  The version's one purple moment. */
export function OrderCard({
  amount,
  fresh = true,
  layout = false,
  className,
  style,
}: {
  amount: string;
  /** Only the newest order is purple; older ones are ink. */
  fresh?: boolean;
  /** In a list that moves down as newer orders land on top. */
  layout?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const t = useTranslations();
  return (
    <motion.div
      className={cn("absolute flex items-center gap-2 border border-border bg-card py-1.5 pl-1.5 pr-3 shadow-lg", className)}
      style={style}
      layout={layout}
      initial={{ opacity: 0, y: -12, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={POP}
    >
      <span
        className={cn(
          "flex size-7 items-center justify-center transition-colors duration-slow ease-standard",
          fresh ? "bg-acid text-surface-dark" : "bg-secondary text-foreground",
        )}
      >
        <ShoppingBag className="size-3.5" strokeWidth={2} />
      </span>
      <span className="flex flex-col">
        <span className="whitespace-nowrap font-inter text-xs text-muted-foreground">
          {t("Onboarding.welcome.hero.newOrder")}
        </span>
        <span className="font-inter text-xs font-semibold text-foreground">+{amount}</span>
      </span>
    </motion.div>
  );
}

/** Slower than ENTER: something big settling, the page opening, the glow rising. */
export const RISE = { duration: DURATION.slow * 2, ease: EASE_ENTRANCE };

/** The soft acid glow behind a sale, risen or not. */
export function SaleGlow({ on, style }: { on: boolean; style: CSSProperties }) {
  return (
    <motion.div
      className="absolute rounded-full bg-acid/30 blur-3xl"
      style={style}
      initial={false}
      animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.6 }}
      transition={RISE}
    />
  );
}
