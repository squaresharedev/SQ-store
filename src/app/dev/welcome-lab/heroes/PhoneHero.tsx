"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Link2 } from "lucide-react";
import { samplePhoto, WelcomeStage } from "@/components/onboarding/WelcomeVisuals";
import { EASE_STANDARD, POP } from "@/components/ui/motion-tokens";
import { StoryButton, useStoryBeats, type StoryPoint } from "@/components/ui/story-motion";
import { placeholderBarClass } from "@/components/ui/surface-styles";
import { cn } from "@/lib/utils";
import { LOOPS, OrderCard, RISE, SaleGlow, useAim, usePrice } from "./kit";

/**
 * IN THE BUYER'S HANDS: the same story from the other side. The seller copies
 * the product's link (left); it lands in a chat on a buyer's phone as a
 * preview; a tap opens the product's page, Buy now raises the checkout, and
 * the buyer is thanked while the seller's order lands (right). Taps are a
 * finger's ring, not a pointer: it is a phone.
 */

/** The phone, rising out of the bottom edge (px). */
const PHONE = { left: 190, top: 12, width: 140, height: 300 };
/** Its bezel, and the screen's status bar. */
const BEZEL = 5;
const STATUS = 16;
const CHIP = { left: 18, top: 74 };
/** The link's flight from the chip into the chat (artboard px). */
const FLIGHT = { from: { x: 150, y: 86 }, to: { x: 220, y: 118 } };

const REST: StoryPoint = { x: 0, y: 0 };

type Screen = "chat" | "page" | "pay" | "done";
type Beat = {
  step: number;
  copied: boolean;
  preview: boolean;
  screen: Screen;
  sold: boolean;
  /** A finger on whatever the screen's button is. */
  tap: boolean;
  ms: number;
};

const CHAT = { step: 0, copied: false, preview: false, screen: "chat", sold: false, tap: false } as const;
const SENT = { ...CHAT, copied: true, preview: true };
const BROWSING = { ...SENT, step: 1 };

const STORY: readonly Beat[] = [
  { ...CHAT, ms: 700 },
  { ...CHAT, copied: true, ms: 700 },
  { ...SENT, ms: 1100 },
  { ...BROWSING, tap: true, ms: 320 },
  { ...BROWSING, screen: "page", ms: 1000 },
  { ...BROWSING, screen: "page", tap: true, ms: 320 },
  { ...BROWSING, screen: "pay", ms: 850 },
  { ...BROWSING, screen: "pay", tap: true, ms: 320 },
  { ...BROWSING, step: 2, screen: "done", ms: 900 },
  { ...BROWSING, step: 2, screen: "done", sold: true, ms: 3000 },
];

const SCENES = ["share", "checkout", "paid"] as const;
const ON_PAGE: readonly Screen[] = ["page", "pay", "done"];
const SHEET_UP: readonly Screen[] = ["pay", "done"];

export function PhoneHero() {
  const t = useTranslations();
  const artboardRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const buyRef = useRef<HTMLSpanElement>(null);
  const payRef = useRef<HTMLSpanElement>(null);
  const { beats, beat, playing, setPlaying } = useStoryBeats(STORY, LOOPS, true, "last");
  const tapTarget = beat.tap ? { chat: previewRef, page: buyRef, pay: payRef, done: null }[beat.screen] : null;
  const tap = useAim(artboardRef, tapTarget, REST, beats);
  const price = usePrice();

  return (
    <WelcomeStage
      scene={SCENES[beat.step]}
      steps={[t("Onboarding.welcome.hero.acts.share"), t("Products.buyButton.flow.checkout"), t("Orders.status.paid")]}
      step={beat.step}
      playing={playing}
      onPlayingChange={setPlaying}
      artboardRef={artboardRef}
    >
      <SaleGlow on={beat.sold} style={{ left: 330, top: 70, width: 190, height: 190 }} />

      {/* The seller's side: the link, copied. */}
      <div
        className="absolute flex h-7 items-center gap-2 border border-border bg-card pl-2.5 pr-1 font-inter text-xs font-medium text-foreground shadow-md"
        style={CHIP}
      >
        <Link2 className="size-3.5 shrink-0" strokeWidth={2} />
        {beat.copied ? (
          <span className="whitespace-nowrap">{t("Onboarding.welcome.hero.linkCopied")}</span>
        ) : (
          <span className={cn(placeholderBarClass, "h-1.5 w-20")} />
        )}
        <span className="flex size-5 items-center justify-center bg-foreground text-background">
          {beat.copied ? <Check className="size-3" strokeWidth={3} /> : <Copy className="size-3" strokeWidth={2} />}
        </span>
      </div>

      {/* ...sent: it flies into the chat. */}
      <AnimatePresence>
        {beat.preview && beat.step === 0 && (
          <motion.span
            key="flight"
            className="absolute left-0 top-0 size-2.5 bg-foreground"
            initial={{ x: FLIGHT.from.x, y: FLIGHT.from.y, opacity: 0 }}
            animate={{ x: FLIGHT.to.x, y: FLIGHT.to.y, opacity: [0, 1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: EASE_STANDARD }}
          />
        )}
      </AnimatePresence>

      {/* The buyer's phone, cut off by the artboard's bottom edge. */}
      <div className="absolute inset-0 overflow-hidden">
      <div
        className="absolute overflow-hidden border-foreground/25 bg-surface-light text-surface-dark shadow-lg"
        style={{ ...PHONE, borderWidth: BEZEL }}
      >
        <div className="flex items-center justify-between px-2.5" style={{ height: STATUS }}>
          <span className="h-1 w-5 bg-surface-dark/70" />
          <span className="h-1.5 w-10 bg-surface-dark" />
          <span className="h-1 w-5 bg-surface-dark/40" />
        </div>

        {/* The chat. */}
        <div className="flex flex-col gap-2 px-2.5 pt-2">
          <div className="flex items-center gap-1.5">
            <span className="size-4 bg-surface-dark/15" />
            <span className="h-1.5 w-12 bg-surface-dark/60" />
          </div>
          <span className="h-4 w-20 bg-surface-dark/8" />
          <span className="h-4 w-16 self-end bg-surface-dark" />
          <AnimatePresence>
            {beat.preview && (
              <motion.div
                key="preview"
                ref={previewRef}
                className="flex w-28 flex-col gap-1 bg-surface-dark/8 p-1"
                initial={{ opacity: 0, scale: 0.8, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ ...POP, delay: beat.step === 0 ? 0.36 : 0 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture */}
                <img src={samplePhoto("succulent")} alt="" draggable={false} className="h-15 w-full object-cover" />
                <span className="truncate px-0.5 font-inter text-xs font-semibold">{t("Onboarding.welcome.hero.product")}</span>
                <span className="px-0.5 pb-0.5 font-inter text-xs text-surface-dark/60">{price}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* The product's page, sliding up over the chat. */}
        <AnimatePresence>
          {ON_PAGE.includes(beat.screen) && (
            <motion.div
              key="page"
              className="absolute inset-x-0 bottom-0 flex flex-col bg-surface-light"
              style={{ top: STATUS }}
              initial={{ y: PHONE.height }}
              animate={{ y: 0 }}
              exit={{ y: PHONE.height }}
              transition={RISE}
            >
              <div className="relative h-26 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture */}
                <img src={samplePhoto("succulent")} alt="" draggable={false} className="size-full object-cover" />
                <span className="absolute left-1.5 top-1.5 flex items-center gap-1 bg-surface-light px-1.5 py-0.5 font-inter text-xs font-medium">
                  <span className="size-1.5 bg-surface-dark" />
                  {t("Onboarding.welcome.hero.live")}
                </span>
              </div>
              <div className="flex flex-col gap-1 p-2.5">
                <span className="truncate font-inter text-xs font-semibold">{t("Onboarding.welcome.hero.product")}</span>
                <span className="font-inter text-xs text-surface-dark/60">{price}</span>
                <StoryButton
                  buttonRef={buyRef}
                  pressed={beat.tap && beat.screen === "page"}
                  className="mt-1.5 h-6 w-full bg-surface-dark text-surface-light"
                >
                  {t("Onboarding.welcome.hero.buyNow")}
                </StoryButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The checkout, a sheet over the page, then the thanks. */}
        <AnimatePresence>
          {SHEET_UP.includes(beat.screen) && (
            <motion.div
              key="sheet"
              className="absolute inset-x-0 flex flex-col gap-2 bg-surface-dark p-2.5 text-surface-light"
              style={{ top: 128, height: 104 }}
              initial={{ y: PHONE.height }}
              animate={{ y: 0 }}
              exit={{ y: PHONE.height }}
              transition={RISE}
            >
              <span className="h-0.5 w-6 self-center bg-surface-light/30" />
              <AnimatePresence mode="wait" initial={false}>
                {beat.screen === "done" ? (
                  <motion.div
                    key="thanks"
                    className="flex flex-1 flex-col items-center justify-center gap-1.5"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={POP}
                  >
                    <span className="flex size-7 items-center justify-center bg-surface-light text-surface-dark">
                      <Check className="size-4" strokeWidth={3} />
                    </span>
                    <span className="font-inter text-xs font-semibold">{t("ProductPage.order.thanks")}</span>
                  </motion.div>
                ) : (
                  <motion.div key="pay" className="flex flex-1 flex-col gap-2" exit={{ opacity: 0 }}>
                    <div className="flex items-center justify-between font-inter text-xs">
                      <span className="text-surface-light/60">{t("Products.buyButton.demo.total")}</span>
                      <span className="font-semibold">{price}</span>
                    </div>
                    <StoryButton
                      buttonRef={payRef}
                      pressed={beat.tap && beat.screen === "pay"}
                      className="mt-auto h-7 w-full bg-surface-light text-surface-dark"
                    >
                      {t("Products.buyButton.flow.checkout")}
                    </StoryButton>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      </div>

      {/* A finger's tap (offsets skip the bezel, so it is added back). */}
      <AnimatePresence>
        {beat.tap && (
          <motion.span
            key={beats}
            className="absolute size-6 rounded-full border-2 border-surface-dark/50 bg-surface-dark/15"
            style={{ left: tap.x + BEZEL - 12, top: tap.y + BEZEL - 12 }}
            initial={{ opacity: 0, scale: 1.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2, ease: EASE_STANDARD }}
          />
        )}
      </AnimatePresence>

      {/* The seller's side again: the order. */}
      <AnimatePresence>{beat.sold && <OrderCard key="order" amount={price} style={{ left: 352, top: 150 }} />}</AnimatePresence>
    </WelcomeStage>
  );
}
