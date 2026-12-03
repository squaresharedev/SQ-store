"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { Check, Plus } from "lucide-react";
import { samplePhoto, WelcomeStage, type SamplePhoto } from "@/components/onboarding/WelcomeVisuals";
import { DURATION, POP } from "@/components/ui/motion-tokens";
import { StoryButton, StoryCursor, useStoryBeats, type StoryPoint } from "@/components/ui/story-motion";
import { hash01, LOOPS, OrderCard, RISE, SaleGlow, useAim, usePrice } from "./kit";

/**
 * ANY WEBSITE, A STORE: the marketing site's headline as a story. The seller's
 * own website (light: it is theirs) gets a block dropped into it, which
 * materialises out of square pixels into three products, the way the site's
 * PixelButton fills (docs/cool-design.md §4). A buyer presses Buy now,
 * Square Share's black checkout slides in over the site, it is paid, and the
 * order lands.
 */

/** The seller's site, its drawn address bar, and the slot the store drops into (px). */
const WINDOW = { left: 24, top: 10, width: 360, height: 222 };
const CHROME = 22;
const SLOT = { left: 14, top: 120, width: 332, height: 90 };
/** The checkout's width, sliding in from the window's right edge. */
const SHEET_WIDTH = 168;

/** The pixels the store materialises out of: cell size, and where the sweep
 *  starts (the cursor's click, AIM in story-motion). */
const CELL = 12;
const ORIGIN = { x: SLOT.width * 0.78, y: SLOT.height * 0.8 };
/** The sweep's length (s), how much of each cell's delay is distance rather
 *  than scatter, and how far the farthest cell is. */
const SWEEP = 0.42;
const DIRECTIONAL = 0.8;
const FARTHEST = Math.hypot(Math.max(ORIGIN.x, SLOT.width - ORIGIN.x), Math.max(ORIGIN.y, SLOT.height - ORIGIN.y));
const COLS = Math.ceil(SLOT.width / CELL);
const PIXELS = Array.from({ length: COLS * Math.ceil(SLOT.height / CELL) }, (_, index) => {
  const x = (index % COLS) * CELL;
  const y = Math.floor(index / COLS) * CELL;
  const distance = Math.hypot(x + CELL / 2 - ORIGIN.x, y + CELL / 2 - ORIGIN.y) / FARTHEST;
  return { x, y, delay: (DIRECTIONAL * distance + (1 - DIRECTIONAL) * hash01(index + 1)) * SWEEP };
});

/** The store's three products and their prices; the middle one is bought. */
const CARDS: readonly { photo: SamplePhoto; amount: number }[] = [
  { photo: "camera", amount: 129 },
  { photo: "succulent", amount: 24 },
  { photo: "headphones", amount: 89 },
];
const BOUGHT = 1;

const REST: StoryPoint = { x: 452, y: 214 };

type Aim = "rest" | "slot" | "buy" | "pay";
type Beat = {
  step: number;
  store: boolean;
  /** The pixels filling the slot, clearing off the store, or gone. */
  pixels: "none" | "fill" | "clear";
  checkout: boolean;
  paid: boolean;
  sold: boolean;
  cursor: Aim;
  press: boolean;
  ms: number;
};

const SITE = { step: 0, store: false, pixels: "none", checkout: false, paid: false, sold: false, press: false } as const;
const STORE = { ...SITE, store: true };
const CHECKOUT = { ...STORE, step: 1, checkout: true };
const PAID = { ...CHECKOUT, step: 2, paid: true };

const STORY: readonly Beat[] = [
  { ...SITE, cursor: "rest", ms: 900 },
  { ...SITE, cursor: "slot", ms: 700 },
  { ...SITE, cursor: "slot", press: true, ms: 240 },
  { ...SITE, pixels: "fill", cursor: "slot", ms: 520 },
  { ...STORE, pixels: "clear", cursor: "slot", ms: 850 },
  { ...STORE, step: 1, cursor: "buy", ms: 700 },
  { ...STORE, step: 1, cursor: "buy", press: true, ms: 240 },
  { ...CHECKOUT, cursor: "buy", ms: 750 },
  { ...CHECKOUT, cursor: "pay", ms: 600 },
  { ...CHECKOUT, cursor: "pay", press: true, ms: 240 },
  { ...PAID, cursor: "pay", ms: 700 },
  { ...PAID, sold: true, cursor: "rest", ms: 3000 },
];

const SCENES = ["storefront", "checkout", "paid"] as const;

export function AnyWebsiteHero() {
  const t = useTranslations();
  const artboardRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const buyRef = useRef<HTMLSpanElement>(null);
  const payRef = useRef<HTMLSpanElement>(null);
  const { beats, beat, playing, setPlaying } = useStoryBeats(STORY, LOOPS, true, "last");
  const targets = { rest: null, slot: slotRef, buy: buyRef, pay: payRef };
  const aim = useAim(artboardRef, targets[beat.cursor], REST, beats);
  const prices = [usePrice(CARDS[0].amount), usePrice(CARDS[1].amount), usePrice(CARDS[2].amount)];
  const price = prices[BOUGHT];

  return (
    <WelcomeStage
      scene={SCENES[beat.step]}
      steps={[t("Nav.main.storefront.label"), t("Products.buyButton.flow.checkout"), t("Orders.status.paid")]}
      step={beat.step}
      playing={playing}
      onPlayingChange={setPlaying}
      artboardRef={artboardRef}
    >
      <SaleGlow on={beat.sold} style={{ left: 330, top: 60, width: 200, height: 200 }} />

      {/* The seller's own website. */}
      <div className="absolute overflow-hidden border border-border bg-surface-light text-surface-dark shadow-lg" style={WINDOW}>
        <div className="flex items-center gap-1.5 border-b border-surface-dark/10 px-2.5" style={{ height: CHROME }}>
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-1.5 rounded-full bg-surface-dark/20" />
          ))}
          <span className="ml-2 h-2.5 w-32 rounded-full bg-surface-dark/10" />
        </div>
        <div className="absolute flex items-center gap-1.5" style={{ left: 14, top: CHROME + 12 }}>
          <span className="size-2.5 bg-surface-dark" />
          <span className="h-1.5 w-14 bg-surface-dark/70" />
        </div>
        <div className="absolute flex gap-2" style={{ right: 14, top: CHROME + 15 }}>
          {[0, 1, 2].map((link) => (
            <span key={link} className="h-1 w-6 bg-surface-dark/25" />
          ))}
        </div>
        <div className="absolute flex flex-col gap-1.5" style={{ left: 14, top: CHROME + 30 }}>
          <span className="h-3 w-52 bg-surface-dark" />
          <span className="h-3 w-36 bg-surface-dark" />
          <span className="mt-1 h-1.5 w-56 bg-surface-dark/25" />
          <span className="h-1.5 w-44 bg-surface-dark/25" />
        </div>

        {/* The slot, then the store in it. */}
        <div ref={slotRef} className="absolute" style={SLOT}>
          {beat.store ? (
            <div className="grid size-full grid-cols-3 gap-2.5">
              {CARDS.map((card, index) => (
                <div key={card.photo} className="flex min-w-0 flex-col gap-1.5">
                  <div className="relative min-h-0 flex-1 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture */}
                    <img src={samplePhoto(card.photo)} alt="" draggable={false} className="size-full object-cover" />
                    <span className="absolute bottom-1 left-1 bg-surface-light px-1 font-inter text-xs font-semibold">
                      {prices[index]}
                    </span>
                  </div>
                  {index === BOUGHT ? (
                    <StoryButton
                      buttonRef={buyRef}
                      pressed={beat.press && beat.cursor === "buy"}
                      className="h-6 shrink-0 bg-surface-dark text-surface-light"
                    >
                      {t("Onboarding.welcome.hero.buyNow")}
                    </StoryButton>
                  ) : (
                    <span className="inline-flex h-6 shrink-0 items-center justify-center bg-surface-dark font-inter text-xs font-medium text-surface-light">
                      {t("Onboarding.welcome.hero.buyNow")}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex size-full items-center justify-center border border-dashed border-surface-dark/30">
              <span className="flex size-6 items-center justify-center bg-surface-dark/10">
                <Plus className="size-3.5" strokeWidth={2} />
              </span>
            </div>
          )}
          <AnimatePresence>
            {beat.pixels !== "none" && (
              <motion.div key="pixels" className="absolute inset-0 overflow-hidden" exit={{ opacity: 0 }}>
                {PIXELS.map((pixel) => (
                  <motion.span
                    key={`${pixel.x}-${pixel.y}`}
                    className="absolute bg-surface-dark"
                    style={{ left: pixel.x, top: pixel.y, width: CELL - 1, height: CELL - 1 }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: beat.pixels === "fill" ? 1 : 0 }}
                    transition={{ duration: DURATION.fast, delay: pixel.delay }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Square Share's checkout, over the site. */}
        <AnimatePresence>
          {beat.checkout && (
            <motion.div
              key="checkout"
              className="absolute bottom-0 right-0 flex flex-col gap-3 bg-surface-dark p-3 text-surface-light"
              style={{ top: CHROME, width: SHEET_WIDTH }}
              initial={{ x: SHEET_WIDTH }}
              animate={{ x: 0 }}
              exit={{ x: SHEET_WIDTH }}
              transition={RISE}
            >
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture */}
                <img src={samplePhoto("succulent")} alt="" draggable={false} className="size-9 shrink-0 object-cover" />
                <div className="min-w-0">
                  <p className="line-clamp-2 font-inter text-xs font-semibold leading-tight">{t("Onboarding.welcome.hero.product")}</p>
                  <p className="font-inter text-xs text-surface-light/60">{price}</p>
                </div>
              </div>
              <span className="h-px bg-surface-light/15" />
              <div className="flex items-center justify-between font-inter text-xs">
                <span className="text-surface-light/60">{t("Products.buyButton.demo.total")}</span>
                <span className="font-semibold">{price}</span>
              </div>
              <div className="mt-auto">
                <AnimatePresence mode="wait" initial={false}>
                  {beat.paid ? (
                    <motion.div
                      key="paid"
                      className="flex h-8 items-center justify-center gap-2 font-inter text-xs font-medium"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={POP}
                    >
                      <span className="flex size-5 items-center justify-center bg-surface-light text-surface-dark">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                      {t("Orders.status.paid")}
                    </motion.div>
                  ) : (
                    <motion.div key="pay" exit={{ opacity: 0 }}>
                      <StoryButton
                        buttonRef={payRef}
                        pressed={beat.press && beat.cursor === "pay"}
                        className="h-8 w-full bg-surface-light text-surface-dark"
                      >
                        {t("Products.buyButton.flow.checkout")}
                      </StoryButton>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>{beat.sold && <OrderCard key="order" amount={price} style={{ left: 350, top: 136 }} />}</AnimatePresence>

      <StoryCursor aim={aim} story={STORY} beats={beats} />
    </WelcomeStage>
  );
}
