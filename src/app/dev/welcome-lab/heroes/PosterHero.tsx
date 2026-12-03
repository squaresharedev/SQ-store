"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { AtSign, Check, Globe, Link2, MessageCircle } from "lucide-react";
import { samplePhoto, WelcomeStage, type SamplePhoto } from "@/components/onboarding/WelcomeVisuals";
import { ENTER, POP } from "@/components/ui/motion-tokens";
import { useStoryBeats } from "@/components/ui/story-motion";
import { cn } from "@/lib/utils";
import { LOOPS, OrderCard, RISE, SaleGlow, usePrice } from "./kit";

/**
 * THE POSTER: no interface at all, the marketing site's own register. The
 * three words in display type, each lighting up in turn until the slogan
 * stands whole, beside a picture that does what the word says: six products
 * land in a grid (Design), one lifts out with its link (Share), and an order
 * lands on it (Sell). No cursor; the words are the story's steps, so the strip
 * under the stage keeps only the play/pause control.
 */

/** The words' column and the picture's box (px). */
const WORDS = { left: 22, top: 0, width: 232, height: 248 };
const PICTURE = { left: 270, top: 8, size: 232 };
/** The largest the words are set (px); a longer word shrinks all three to fit. */
const WORD_MAX = 58;

/** The grid: 3 by 2 squares, with the bought product second. */
const TILE = 72;
const GAP = 8;
const GRID_TOP = (PICTURE.size - (2 * TILE + GAP)) / 2;
const TILES: readonly SamplePhoto[] = ["camera", "succulent", "headphones", "watch", "mouse", "speaker"];
const HERO = 1;
/** How far the bought product grows, and where it moves to, when it is shared. */
const LIFT = { scale: 1.85, y: 22 };
const TILE_STAGGER = 0.08;
const SHARE_PLACES = [MessageCircle, AtSign, Globe] as const;

type Beat = { step: number; tiles: number; lifted: boolean; copied: boolean; sold: boolean; ms: number };

const STORY: readonly Beat[] = [
  { step: 0, tiles: 0, lifted: false, copied: false, sold: false, ms: 450 },
  { step: 0, tiles: TILES.length, lifted: false, copied: false, sold: false, ms: 1500 },
  { step: 1, tiles: TILES.length, lifted: true, copied: false, sold: false, ms: 900 },
  { step: 1, tiles: TILES.length, lifted: true, copied: true, sold: false, ms: 1300 },
  { step: 2, tiles: TILES.length, lifted: true, copied: true, sold: true, ms: 3000 },
];

const ACT_KEYS = [
  "Onboarding.welcome.hero.acts.design",
  "Onboarding.welcome.hero.acts.share",
  "Onboarding.welcome.hero.acts.sell",
] as const;
const SCENES = ["design", "share", "sell"] as const;

/** The size the three words are set at: WORD_MAX, or smaller where the
 *  longest of them would not fit the column. Measured once the font is in. */
function useWordSize(words: readonly string[]) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(WORD_MAX);
  const key = words.join("|");
  useLayoutEffect(() => {
    const measure = () => {
      const box = measureRef.current;
      if (!box) return;
      const widest = Math.max(...Array.from(box.children, (child) => (child as HTMLElement).offsetWidth));
      setSize(widest > 0 ? Math.min(WORD_MAX, (WORD_MAX * WORDS.width) / widest) : WORD_MAX);
    };
    measure();
    document.fonts?.ready.then(measure);
  }, [key]);
  return { measureRef, size };
}

export function PosterHero() {
  const t = useTranslations();
  const { beat, playing, setPlaying } = useStoryBeats(STORY, LOOPS, true, "last");
  const words = ACT_KEYS.map((key) => t(key));
  const { measureRef, size } = useWordSize(words);
  const price = usePrice();

  return (
    <WelcomeStage scene={SCENES[beat.step]} steps={[]} step={beat.step} playing={playing} onPlayingChange={setPlaying}>
      {/* The words at WORD_MAX, unseen, to measure. */}
      <div ref={measureRef} className="invisible absolute left-0 top-0 flex flex-col">
        {words.map((word) => (
          <span
            key={word}
            className="w-max whitespace-nowrap font-display font-bold uppercase tracking-tighter"
            style={{ fontSize: WORD_MAX }}
          >
            {word}.
          </span>
        ))}
      </div>

      <div className="absolute flex flex-col justify-center gap-1" style={WORDS}>
        {words.map((word, index) => (
          <span
            key={word}
            className={cn(
              "w-max whitespace-nowrap font-display font-bold uppercase leading-none tracking-tighter transition-colors duration-slow ease-standard motion-reduce:transition-none",
              index <= beat.step ? "text-foreground" : "text-foreground/15",
            )}
            style={{ fontSize: size }}
          >
            {word}.
          </span>
        ))}
      </div>

      <div className="absolute" style={{ left: PICTURE.left, top: PICTURE.top, width: PICTURE.size, height: PICTURE.size }}>
        <SaleGlow on={beat.sold} style={{ left: 16, top: 0, width: 200, height: 200 }} />
        {TILES.map((photo, index) => {
          const hero = index === HERO;
          const landed = index < beat.tiles;
          return (
            <motion.div
              key={photo}
              className={cn("absolute overflow-hidden", hero && "z-10 shadow-lg", !landed && "border border-dashed border-foreground/20")}
              style={{
                left: (index % 3) * (TILE + GAP),
                top: GRID_TOP + Math.floor(index / 3) * (TILE + GAP),
                width: TILE,
                height: TILE,
              }}
              initial={false}
              animate={
                beat.lifted
                  ? hero
                    ? { scale: LIFT.scale, y: LIFT.y, opacity: 1 }
                    : { scale: 0.9, y: 0, opacity: 0.15 }
                  : { scale: 1, y: 0, opacity: 1 }
              }
              transition={RISE}
            >
              <AnimatePresence initial={false}>
                {landed && (
                  <motion.img
                    key="photo"
                    src={samplePhoto(photo)}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 size-full object-cover"
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ ...ENTER, delay: index * TILE_STAGGER }}
                  />
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}

        {/* Share: its link, and where it goes. */}
        <AnimatePresence>
          {beat.lifted && (
            <motion.div
              key="share"
              className="absolute inset-x-0 z-20 flex items-center justify-center gap-1.5"
              style={{ top: PICTURE.size - 30 }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={ENTER}
            >
              <span className="flex h-7 items-center gap-2 border border-border bg-card px-2.5 font-inter text-xs font-medium text-foreground shadow-md">
                {beat.copied ? <Check className="size-3.5" strokeWidth={3} /> : <Link2 className="size-3.5" strokeWidth={2} />}
                {beat.copied && <span className="whitespace-nowrap">{t("Onboarding.welcome.hero.linkCopied")}</span>}
              </span>
              {beat.copied &&
                SHARE_PLACES.map((Place, index) => (
                  <motion.span
                    key={index}
                    className="flex size-7 items-center justify-center border border-border bg-card text-foreground"
                    initial={{ opacity: 0, x: -8, scale: 0.6 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ ...POP, delay: index * TILE_STAGGER }}
                  >
                    <Place className="size-3.5" strokeWidth={2} />
                  </motion.span>
                ))}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {beat.sold && <OrderCard key="order" amount={price} className="z-20" style={{ left: 80, top: 134 }} />}
        </AnimatePresence>
      </div>
    </WelcomeStage>
  );
}
