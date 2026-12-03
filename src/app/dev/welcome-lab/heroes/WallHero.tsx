"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { SAMPLE_PHOTOS, samplePhoto, WelcomeStage, type SamplePhoto } from "@/components/onboarding/WelcomeVisuals";
import { ENTER, POP } from "@/components/ui/motion-tokens";
import { StoryButton, StoryCursor, useStoryBeats, type StoryPoint } from "@/components/ui/story-motion";
import { placeholderBarClass } from "@/components/ui/surface-styles";
import { cn } from "@/lib/utils";
import { LOOPS, OrderCard, SaleGlow, useAim, usePrice } from "./kit";

/**
 * THE WALL: a poster rather than a demo. Behind, a wall of products drifts in
 * slow columns, the marketing site's grid made of real things for sale. In
 * front, one product's page at a time; the cursor buys each, and the orders
 * stack up on the right, only the newest one purple, while the sales total
 * climbs on the left. The wall drifts only while the story plays, so it
 * stops with it.
 */

/** The wall: columns of squares (px), each column drifting at its own pace. */
const WALL = { columns: 6, tile: 76, gap: 8, left: 12 };
/** Seconds for a column to drift one full set of photos; each next column a little slower. */
const DRIFT_SECONDS = 26;
const DRIFT_STEP = 3;
const SET_HEIGHT = SAMPLE_PHOTOS.length * (WALL.tile + WALL.gap);

/** The featured page, the orders' column and the total (px). */
const PAGE = { left: 180, top: 14, width: 160, height: 220 };
const ORDERS = { left: 356, top: 18 };
const TOTAL = { left: 22, top: 182 };

/** The products the story sells, in turn. */
const FEATURED: readonly { photo: SamplePhoto; amount: number }[] = [
  { photo: "succulent", amount: 24 },
  { photo: "headphones", amount: 89 },
  { photo: "camera", amount: 129 },
];

const REST: StoryPoint = { x: 126, y: 120 };

type Beat = { product: number; orders: number; cursor: "rest" | "buy"; press: boolean; ms: number };

const STORY: readonly Beat[] = FEATURED.flatMap((_, product): Beat[] => [
  { product, orders: product, cursor: "rest", press: false, ms: product === 0 ? 900 : 600 },
  { product, orders: product, cursor: "buy", press: false, ms: 650 },
  { product, orders: product, cursor: "buy", press: true, ms: 240 },
  {
    product,
    orders: product + 1,
    cursor: "rest",
    press: false,
    ms: product === FEATURED.length - 1 ? 3000 : 900,
  },
]);

/** One column's photos, starting further along for each column so no row repeats. */
const columnPhotos = (column: number) =>
  Array.from({ length: SAMPLE_PHOTOS.length }, (_, index) => SAMPLE_PHOTOS[(index + column * 2) % SAMPLE_PHOTOS.length]);

/** The wall's two drifts, up and down: one set of photos, then the same set again. */
const DRIFT_KEYFRAMES = `
@keyframes welcome-lab-drift-up { from { transform: translateY(0) } to { transform: translateY(-${SET_HEIGHT}px) } }
@keyframes welcome-lab-drift-down { from { transform: translateY(-${SET_HEIGHT}px) } to { transform: translateY(0) } }
`;

export function WallHero() {
  const t = useTranslations();
  const artboardRef = useRef<HTMLDivElement>(null);
  const buyRef = useRef<HTMLSpanElement>(null);
  const { beats, beat, playing, running, setPlaying } = useStoryBeats(STORY, LOOPS, true, "last");
  const aim = useAim(artboardRef, beat.cursor === "buy" ? buyRef : null, REST, beats);
  const featured = FEATURED[beat.product];
  const prices = [usePrice(FEATURED[0].amount), usePrice(FEATURED[1].amount), usePrice(FEATURED[2].amount)];
  const sold = FEATURED.slice(0, beat.orders).reduce((sum, product) => sum + product.amount, 0);
  const total = usePrice(sold);

  return (
    <WelcomeStage
      scene={`product-${beat.product + 1}`}
      steps={[]}
      step={0}
      playing={playing}
      onPlayingChange={setPlaying}
      artboardRef={artboardRef}
    >
      <style>{DRIFT_KEYFRAMES}</style>

      {/* The wall, fading out at its top and bottom edges. */}
      <div className="absolute inset-0 overflow-hidden opacity-35 [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]">
        {Array.from({ length: WALL.columns }, (_, column) => (
          <div
            key={column}
            className="absolute top-0 flex flex-col"
            style={{
              left: WALL.left + column * (WALL.tile + WALL.gap),
              gap: WALL.gap,
              animation: `welcome-lab-drift-${column % 2 ? "down" : "up"} ${DRIFT_SECONDS + column * DRIFT_STEP}s linear infinite`,
              animationPlayState: running ? "running" : "paused",
            }}
          >
            {[...columnPhotos(column), ...columnPhotos(column)].map((photo, index) => (
              // eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture
              <img
                key={index}
                src={samplePhoto(photo)}
                alt=""
                draggable={false}
                className="shrink-0 object-cover"
                style={{ width: WALL.tile, height: WALL.tile }}
              />
            ))}
          </div>
        ))}
      </div>

      <SaleGlow on={beat.orders > beat.product} style={{ left: 300, top: -30, width: 220, height: 200 }} />

      {/* The product on show, one after another. */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={featured.photo}
          className="absolute flex flex-col overflow-hidden border border-border bg-surface-light text-surface-dark shadow-lg"
          style={PAGE}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={ENTER}
        >
          <div className="relative h-29 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture */}
            <img src={samplePhoto(featured.photo)} alt="" draggable={false} className="size-full object-cover" />
            <span className="absolute left-1.5 top-1.5 flex items-center gap-1 bg-surface-light px-1.5 py-0.5 font-inter text-xs font-medium">
              <span className="size-1.5 bg-surface-dark" />
              {t("Onboarding.welcome.hero.live")}
            </span>
          </div>
          <div className="flex flex-1 flex-col gap-1.5 p-2.5">
            <span className={cn(placeholderBarClass, "h-2 w-3/4 bg-surface-dark/20")} />
            <span className="font-inter text-xs font-semibold">{prices[beat.product]}</span>
            <StoryButton
              buttonRef={buyRef}
              pressed={beat.press}
              className="mt-auto h-7 w-full bg-surface-dark text-surface-light"
            >
              {t("Onboarding.welcome.hero.buyNow")}
            </StoryButton>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* The orders, newest on top. */}
      <div className="absolute flex flex-col gap-2" style={ORDERS}>
        <AnimatePresence initial={false}>
          {FEATURED.slice(0, beat.orders)
            .map((product, index) => (
              <OrderCard
                key={product.photo}
                layout
                amount={prices[index]}
                fresh={index === beat.orders - 1}
                className="relative"
              />
            ))
            .reverse()}
        </AnimatePresence>
      </div>

      {/* What has sold so far. */}
      <AnimatePresence>
        {beat.orders > 0 && (
          <motion.div
            key="total"
            className="absolute flex flex-col border border-border bg-card px-3 py-2 shadow-md"
            style={TOTAL}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={POP}
          >
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              {t("Analytics.tiles.sales")}
            </span>
            <motion.span
              key={sold}
              className="font-display text-xl font-bold text-foreground"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={POP}
            >
              {total}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      <StoryCursor aim={aim} story={STORY} beats={beats} />
    </WelcomeStage>
  );
}
