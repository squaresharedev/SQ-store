"use client";

import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { AtSign, Check, Copy, Globe, Link2, MessageCircle, Plus, ShoppingBag } from "lucide-react";
import { BrandMarkIcon } from "@/components/ui/BrandMarkIcon";
import { BrowserChrome } from "@/components/ui/BrowserChrome";
import { CardBackdrop } from "@/components/ui/CardBackdrop";
import { DURATION, EASE_ENTRANCE, ENTER, POP } from "@/components/ui/motion-tokens";
import {
  aimWithin,
  StoryButton,
  StoryCursor,
  StoryPlayToggle,
  useStoryBeats,
  type StoryPoint,
} from "@/components/ui/story-motion";
import { brandStageClass, placeholderBarClass } from "@/components/ui/surface-styles";
import type { MessageKey } from "@/i18n/types";
import { formatPriceShort } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * THE WELCOME FLOW'S PICTURE: what Square Share does, as a motion graphic in
 * the marketing site's language (black stage, square corners, real product
 * photos, one purple moment) rather than a paragraph.
 *
 * Three acts, each named under the stage as it plays:
 *   1. Design. A storefront grid fills with products; the cursor places the
 *      last one.
 *   2. Share. Clicking it opens the product's own page, live; its link is
 *      copied and goes out to a chat, a bio, a website.
 *   3. Sell. A buyer presses Buy and the order lands, the one purple flourish
 *      (styles.md §2.4).
 *
 * It plays `LOOPS` times and rests on its last frame, the finished picture,
 * with a play/pause control for anyone who wants it again or wants it still.
 * Under reduced motion it opens on that finished picture and never moves by
 * itself. A layer with words in it is unmounted while it is off stage, never
 * left at opacity 0, so between moves every word on screen is fully drawn.
 *
 * Drawn on a fixed artboard and scaled to fit, so a phone sees the same
 * composition as a laptop, only smaller. Decorative: the slide's line says the
 * same in words, so everything but the play/pause control is hidden from
 * assistive tech.
 *
 * Other versions of this picture, on the same WelcomeStage, are in the dev
 * lab: /dev/welcome-lab.
 */

/** The artboard everything is laid out on (px). It is scaled to the stage's
 *  width, never past 1, so the positions below are the same on every screen. */
const ARTBOARD = { width: 520, height: 248 } as const;

/** The sample storefront's product photos (public/sample-storefront). */
export const SAMPLE_PHOTOS = ["succulent", "camera", "headphones", "watch", "mouse", "speaker"] as const;
export type SamplePhoto = (typeof SAMPLE_PHOTOS)[number];

/** Photos from the sample storefront, so the picture shows products, not boxes. */
export const samplePhoto = (name: SamplePhoto) => `/sample-storefront/${name}.webp`;

/** The product the story is about: the tile the cursor places and opens. */
const HERO_PHOTO = samplePhoto("succulent");

/** The rest of the grid, in the order they pop in, with their cell. */
const GRID_TILES = [
  { photo: samplePhoto("camera"), cell: "col-start-3 row-start-1" },
  { photo: samplePhoto("headphones"), cell: "col-start-4 row-start-1" },
  { photo: samplePhoto("watch"), cell: "col-start-3 row-start-2" },
  { photo: samplePhoto("mouse"), cell: "col-start-4 row-start-2" },
] as const;

/** Where the product goes once it is shared: a chat, a bio, a website. */
const SHARE_PLACES = [MessageCircle, AtSign, Globe] as const;

/** The price on the drawn page and the order it brings in. */
export const HERO_PRICE = { amount: 24, currency: "EUR" } as const;

const ACTS = ["design", "share", "sell"] as const;
type Act = (typeof ACTS)[number];

/** Each act's word under the stage. */
const ACT_LABEL: Record<Act, MessageKey> = {
  design: "Onboarding.welcome.hero.acts.design",
  share: "Onboarding.welcome.hero.acts.share",
  sell: "Onboarding.welcome.hero.acts.sell",
};

/** Where the cursor can be heading: out of the way, or onto one of the three
 *  things it presses. */
type Aim = "rest" | "tile" | "copy" | "buy";

/** Where the cursor waits (artboard px): under the grid, clear of everything. */
const REST: StoryPoint = { x: 188, y: 226 };

/**
 * THE STORY, beat by beat: the act it belongs to, what is on the stage (how
 * many grid tiles, whether the hero tile, the page, the copied link and the
 * order are there), where the cursor is heading, whether it is pressing, and
 * how long the beat holds (ms). The last beat is the finished picture, the one
 * it rests on.
 */
type Beat = {
  act: Act;
  tiles: number;
  hero: boolean;
  page: boolean;
  copied: boolean;
  sold: boolean;
  cursor: Aim;
  press: boolean;
  ms: number;
};

const EMPTY = { tiles: 0, hero: false, page: false, copied: false, sold: false, press: false };
const FILLED = { ...EMPTY, tiles: GRID_TILES.length };
const PLACED = { ...FILLED, hero: true };
const OPEN = { ...PLACED, page: true };
const SHARED = { ...OPEN, copied: true };

const STORY: readonly Beat[] = [
  { act: "design", ...EMPTY, cursor: "rest", ms: 500 },
  { act: "design", ...FILLED, cursor: "rest", ms: 850 },
  { act: "design", ...FILLED, cursor: "tile", ms: 700 },
  { act: "design", ...FILLED, cursor: "tile", press: true, ms: 240 },
  { act: "design", ...PLACED, cursor: "tile", ms: 800 },
  { act: "share", ...PLACED, cursor: "tile", press: true, ms: 240 },
  { act: "share", ...OPEN, cursor: "tile", ms: 950 },
  { act: "share", ...OPEN, cursor: "copy", ms: 700 },
  { act: "share", ...OPEN, cursor: "copy", press: true, ms: 240 },
  { act: "share", ...SHARED, cursor: "copy", ms: 1150 },
  { act: "sell", ...SHARED, cursor: "buy", ms: 700 },
  { act: "sell", ...SHARED, cursor: "buy", press: true, ms: 240 },
  { act: "sell", ...SHARED, sold: true, cursor: "rest", ms: 3000 },
];

/** How many times the story plays before it rests on the finished picture. */
const LOOPS = 2;

/** The product page opening out of its tile: slower, it is the main event. */
const PAGE_OPEN = { duration: DURATION.slow * 2, ease: EASE_ENTRANCE };
/** Gap between one grid tile landing and the next (s). */
const TILE_STAGGER = 0.09;

/** How far right of its place the storefront sits until the page opens (px):
 *  centred on the artboard while it is the only thing there, then sliding over
 *  to make room. */
const STOREFRONT_CENTRING = 94;

/** Scales the artboard to the width it is given, never past its own size. */
function useArtboardScale(frameRef: RefObject<HTMLDivElement | null>) {
  const [scale, setScale] = useState(1);
  // Before paint, so the first frame is already the right size.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => setScale(Math.min(1, frame.clientWidth / ARTBOARD.width));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [frameRef]);
  return scale;
}

/**
 * THE STAGE THE PICTURE STANDS ON: a scoped `.dark` surface (brandStageClass)
 * bleeding to the dialog's edges, the marketing site's dot grid, the fixed
 * artboard scaled to fit, and under it a strip naming the story's steps (the
 * current one in ink) beside its play/pause control. Everything but that
 * control is hidden from assistive tech. `children` are drawn on the artboard
 * in its own px (ARTBOARD); `steps` may be empty, leaving just the control.
 */
export function WelcomeStage({
  scene,
  steps,
  step,
  playing,
  onPlayingChange,
  artboardRef,
  children,
}: {
  /** What is on stage now, published as `data-welcome-hero` for scripts. */
  scene: string;
  /** The story's steps, already in words. */
  steps: readonly string[];
  step: number;
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  /** For a story that aims a cursor (aimWithin measures against it). */
  artboardRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const t = useTranslations();
  const frameRef = useRef<HTMLDivElement>(null);
  const scale = useArtboardScale(frameRef);

  return (
    <div className={cn(brandStageClass, "relative -mx-6 overflow-hidden")} data-welcome-hero={scene}>
      <CardBackdrop variant="dots" corner="center" tone="inverse" />

      <div aria-hidden="true" className="relative px-4 pt-4">
        {/* The frame is the width the artboard scales to, and keeps its
            proportions as it does. */}
        <div ref={frameRef} className="mx-auto w-full max-w-130" style={{ height: ARTBOARD.height * scale }}>
          <div
            ref={artboardRef}
            className="relative origin-top-left"
            style={{ width: ARTBOARD.width, height: ARTBOARD.height, transform: `scale(${scale})` }}
          >
            {children}
          </div>
        </div>
      </div>

      {/* The steps, the current one in ink, beside the play/pause control.
          Ink only: a heavier weight would change the word's width and twitch
          the row. */}
      <div className="relative mt-3 flex items-center gap-3 border-t border-border py-1.5 pl-6 pr-4">
        {/* On a phone the numbers go and the letters close up, so the words
            fit whole in every language. */}
        <ol aria-hidden="true" className="flex min-w-0 flex-1 items-center gap-3 sm:gap-6">
          {steps.map((label, index) => (
            <li
              key={label}
              className={cn(
                "flex min-w-0 items-baseline gap-1.5 font-mono text-xs uppercase tracking-wide transition-colors duration-base ease-standard motion-reduce:transition-none sm:tracking-widest",
                index === step ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <span className="hidden sm:inline">{String(index + 1).padStart(2, "0")}</span>
              <span className="truncate">{label}</span>
            </li>
          ))}
        </ol>
        <StoryPlayToggle
          playing={playing}
          label={t(playing ? "Products.buyButton.demo.pause" : "Products.buyButton.demo.play")}
          onClick={() => onPlayingChange(!playing)}
          className="static shrink-0"
          data-welcome-hero-play={playing ? "playing" : "still"}
        />
      </div>
    </div>
  );
}

/**
 * The first slide's picture, on the WelcomeStage. The product page is the one
 * light surface on the black stage, because it is the seller's.
 */
export function WelcomeHero() {
  const t = useTranslations();
  const locale = useLocale();
  const artboardRef = useRef<HTMLDivElement>(null);
  const tileRef = useRef<HTMLSpanElement>(null);
  const copyRef = useRef<HTMLSpanElement>(null);
  const buyRef = useRef<HTMLSpanElement>(null);

  const { beats, beat, playing, setPlaying } = useStoryBeats(STORY, LOOPS, true, "last");
  const actIndex = ACTS.indexOf(beat.act);

  // Where the cursor is heading, measured on the artboard once the thing it
  // aims at is there: its place moves with the length of a label.
  const [aim, setAim] = useState<StoryPoint>(REST);
  useLayoutEffect(() => {
    const artboard = artboardRef.current;
    const targets: Record<Aim, RefObject<HTMLSpanElement | null> | null> = {
      rest: null,
      tile: tileRef,
      copy: copyRef,
      buy: buyRef,
    };
    const node = targets[beat.cursor]?.current;
    if (artboard && node) {
      const point = aimWithin(node, artboard);
      // aimWithin reads layout, not the storefront's slide: add it back while
      // the storefront is still centred.
      const slid = beat.cursor === "tile" && !beat.page ? STOREFRONT_CENTRING : 0;
      setAim({ x: point.x + slid, y: point.y });
    } else {
      setAim(REST);
    }
  }, [beat.cursor, beat.page, beats]);

  const price = formatPriceShort(HERO_PRICE.amount, HERO_PRICE.currency, locale);

  return (
    <WelcomeStage
      scene={beat.act}
      steps={ACTS.map((act) => t(ACT_LABEL[act]))}
      step={actIndex}
      playing={playing}
      onPlayingChange={setPlaying}
      artboardRef={artboardRef}
    >
      {/* 3. The sale, the one purple moment: a glow that rises behind the page. */}
      <motion.div
        className="absolute left-78 top-0 size-48 rounded-full bg-acid/30 blur-3xl"
        initial={false}
        animate={{ opacity: beat.sold ? 1 : 0, scale: beat.sold ? 1 : 0.6 }}
        transition={PAGE_OPEN}
      />

      {/* 1. The storefront: a grid the seller fills. */}
      <motion.div
        className="absolute left-4 top-4 flex h-49 w-75 flex-col overflow-hidden border border-border bg-card shadow-lg"
        initial={false}
        animate={{ x: beat.page ? 0 : STOREFRONT_CENTRING }}
        transition={PAGE_OPEN}
      >
        <BrowserChrome className="px-2 py-1.5">
          <BrandMarkIcon className="size-2.5 text-foreground" />
          <span className={cn(placeholderBarClass, "h-1.5 w-20")} />
        </BrowserChrome>
        <div className="flex h-6 shrink-0 items-center gap-1.5 px-2">
          <span className="size-3 bg-foreground" />
          <span className="h-1.5 w-14 bg-foreground/80" />
          <span className="ml-auto h-1 w-6 bg-foreground/25" />
          <span className="h-1 w-6 bg-foreground/25" />
          <span className="h-1 w-6 bg-foreground/25" />
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-2 gap-1 px-2 pb-2">
          <StoryButton
            buttonRef={tileRef}
            pressed={beat.press && beat.cursor === "tile"}
            className={cn(
              "relative col-span-2 row-span-2 overflow-hidden",
              !beat.hero && "border border-dashed border-foreground/30",
            )}
          >
            <AnimatePresence initial={false}>
              {beat.hero ? (
                <motion.img
                  key="hero"
                  src={HERO_PHOTO}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 size-full object-cover"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={ENTER}
                />
              ) : (
                <motion.span
                  key="slot"
                  className="flex size-6 items-center justify-center bg-foreground/10 text-foreground"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={ENTER}
                >
                  <Plus className="size-3.5" strokeWidth={2} />
                </motion.span>
              )}
            </AnimatePresence>
          </StoryButton>
          {GRID_TILES.map((tile, index) => (
            <span
              key={tile.photo}
              className={cn(
                "relative overflow-hidden",
                tile.cell,
                index >= beat.tiles && "border border-dashed border-foreground/20",
              )}
            >
              <AnimatePresence initial={false}>
                {index < beat.tiles && (
                  <motion.img
                    key="photo"
                    src={tile.photo}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 size-full object-cover"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ ...ENTER, delay: index * TILE_STAGGER }}
                  />
                )}
              </AnimatePresence>
            </span>
          ))}
        </div>
      </motion.div>

      {/* 2. The product's own page, opening out of its tile. Light: it is
          the seller's page, drawn as a buyer sees it. */}
      <AnimatePresence initial={false}>
        {beat.page && (
          <motion.div
            key="page"
            className="absolute left-73 top-2 flex h-52 w-45 flex-col overflow-hidden border border-border bg-surface-light text-surface-dark shadow-lg"
            initial={{ opacity: 0, scale: 0.55, x: -150, y: 24 }}
            animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={PAGE_OPEN}
          >
            <div className="relative h-30 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture; next/image adds no value here. */}
              <img src={HERO_PHOTO} alt="" draggable={false} className="size-full object-cover" />
              <span className="absolute left-1.5 top-1.5 flex items-center gap-1 bg-surface-light px-1.5 py-0.5 font-inter text-xs font-medium">
                <span className="size-1.5 bg-surface-dark" />
                {t("Onboarding.welcome.hero.live")}
              </span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-1 px-2.5 pb-2.5 pt-2">
              <span className="truncate font-inter text-xs font-semibold">
                {t("Onboarding.welcome.hero.product")}
              </span>
              <span className="font-inter text-xs text-surface-dark/60">{price}</span>
              <StoryButton
                buttonRef={buyRef}
                pressed={beat.press && beat.cursor === "buy"}
                className="mt-auto h-7 w-full bg-surface-dark text-surface-light"
              >
                {t("Onboarding.welcome.hero.buyNow")}
              </StoryButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ...its link, copied, and the places it goes. */}
      <motion.div
        className="absolute left-56 top-55 flex items-center gap-1.5"
        initial={false}
        animate={{ opacity: beat.page ? 1 : 0, y: beat.page ? 0 : 8 }}
        transition={ENTER}
      >
        <span className="flex h-7 items-center gap-2 border border-border bg-card pl-2.5 pr-1 font-inter text-xs font-medium text-foreground shadow-md">
          <Link2 className="size-3.5 shrink-0" strokeWidth={2} />
          {beat.copied ? (
            <span className="whitespace-nowrap">{t("Onboarding.welcome.hero.linkCopied")}</span>
          ) : (
            <span className={cn(placeholderBarClass, "h-1.5 w-20")} />
          )}
          <StoryButton
            buttonRef={copyRef}
            pressed={beat.press && beat.cursor === "copy"}
            className="size-5 bg-foreground text-background"
          >
            {beat.copied ? (
              <Check className="size-3" strokeWidth={3} />
            ) : (
              <Copy className="size-3" strokeWidth={2} />
            )}
          </StoryButton>
        </span>
        <AnimatePresence initial={false}>
          {beat.copied &&
            SHARE_PLACES.map((Place, index) => (
              <motion.span
                key={index}
                className="flex size-7 items-center justify-center border border-border bg-card text-foreground"
                initial={{ opacity: 0, x: -10, scale: 0.6 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ ...POP, delay: index * TILE_STAGGER }}
              >
                <Place className="size-3.5" strokeWidth={2} />
              </motion.span>
            ))}
        </AnimatePresence>
      </motion.div>

      {/* 3. ...and it sells. */}
      <AnimatePresence initial={false}>
        {beat.sold && (
          <motion.div
            key="order"
            className="absolute left-94 top-14 flex items-center gap-2 border border-border bg-card py-1.5 pl-1.5 pr-3 shadow-lg"
            initial={{ opacity: 0, y: -12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={POP}
          >
            <span className="flex size-7 items-center justify-center bg-acid text-surface-dark">
              <ShoppingBag className="size-3.5" strokeWidth={2} />
            </span>
            <span className="flex flex-col">
              <span className="whitespace-nowrap font-inter text-xs text-muted-foreground">
                {t("Onboarding.welcome.hero.newOrder")}
              </span>
              <span className="font-inter text-xs font-semibold text-foreground">+{price}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <StoryCursor aim={aim} story={STORY} beats={beats} />
    </WelcomeStage>
  );
}
