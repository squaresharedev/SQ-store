"use client";

import { useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { AtSign, Check, Copy, Link2, MessageCircle, ShoppingBag } from "lucide-react";
import { HERO_PRICE, samplePhoto, WelcomeStage } from "@/components/onboarding/WelcomeVisuals";
import { EASE_STANDARD, ENTER, POP } from "@/components/ui/motion-tokens";
import { StoryButton, StoryCursor, useStoryBeats, type StoryPoint } from "@/components/ui/story-motion";
import { placeholderBarClass } from "@/components/ui/surface-styles";
import { qrPath } from "@/lib/share-card/qr";
import { cn } from "@/lib/utils";
import { LOOPS, SaleGlow, useAim, usePrice } from "./kit";

/**
 * ONE LINK, EVERYWHERE: the product's page in the middle, its link copied, and
 * lines drawing out to the places it goes (a chat, a link-in-bio, someone's
 * website, a printed QR code). Then the orders come back down those lines as
 * acid pixels, and the sales total ticks up under the page.
 */

const CARD = { left: 206, top: 18, width: 108, height: 150 };
const CHIP_TOP = 184;
/** The address the drawn QR code holds. */
const QR_TEXT = "https://squareshare.eu";

type PlaceId = "chat" | "bio" | "site" | "qr";
/** Each place: its box, where its line meets it, and where that line leaves the page (px). */
const PLACES: readonly { id: PlaceId; box: { left: number; top: number; width: number; height: number }; end: StoryPoint; start: StoryPoint }[] = [
  { id: "chat", box: { left: 14, top: 14, width: 136, height: 82 }, end: { x: 150, y: 55 }, start: { x: 206, y: 64 } },
  { id: "bio", box: { left: 14, top: 140, width: 136, height: 92 }, end: { x: 150, y: 186 }, start: { x: 206, y: 148 } },
  { id: "site", box: { left: 370, top: 14, width: 136, height: 86 }, end: { x: 370, y: 57 }, start: { x: 314, y: 64 } },
  { id: "qr", box: { left: 388, top: 132, width: 100, height: 100 }, end: { x: 388, y: 182 }, start: { x: 314, y: 148 } },
];
/** An order's trip back up its line (s). */
const TRIP = 0.45;
/** Gap between one place landing and the next (s). */
const STAGGER = 0.12;

const REST: StoryPoint = { x: 352, y: 226 };

type Beat = {
  step: number;
  copied: boolean;
  places: boolean;
  /** How many orders have come back. */
  orders: number;
  sold: boolean;
  cursor: "rest" | "copy";
  press: boolean;
  ms: number;
};

const LIVE = { step: 0, copied: false, places: false, orders: 0, sold: false, press: false };
const SHARED = { ...LIVE, copied: true, places: true };
const SELLING = { ...SHARED, step: 1, cursor: "rest" as const };

const STORY: readonly Beat[] = [
  { ...LIVE, cursor: "rest", ms: 800 },
  { ...LIVE, cursor: "copy", ms: 700 },
  { ...LIVE, cursor: "copy", press: true, ms: 240 },
  { ...LIVE, copied: true, cursor: "copy", ms: 500 },
  { ...SHARED, cursor: "rest", ms: 1500 },
  { ...SELLING, orders: 1, ms: 560 },
  { ...SELLING, orders: 2, ms: 460 },
  { ...SELLING, orders: 3, ms: 460 },
  { ...SELLING, orders: 4, ms: 700 },
  { ...SELLING, orders: 4, sold: true, ms: 3000 },
];

const SCENES = ["share", "sell"] as const;

/** What each place looks like with the product's link in it. */
function Place({ id, qr }: { id: PlaceId; qr: { size: number; path: string } }) {
  const thumb = (
    // eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture
    <img src={samplePhoto("succulent")} alt="" draggable={false} className="size-5 shrink-0 object-cover" />
  );
  if (id === "chat") {
    return (
      <div className="flex size-full flex-col gap-1.5 p-2">
        <div className="flex items-center gap-1.5 text-foreground">
          <MessageCircle className="size-3" strokeWidth={2} />
          <span className={cn(placeholderBarClass, "h-1.5 w-12")} />
        </div>
        <span className="h-3 w-16 bg-secondary" />
        <div className="flex items-center gap-1.5 self-end bg-foreground p-1 pr-2">
          {thumb}
          <span className="flex flex-col gap-1">
            <span className="h-1 w-12 bg-background/60" />
            <span className="h-1 w-8 bg-background/40" />
          </span>
        </div>
      </div>
    );
  }
  if (id === "bio") {
    return (
      <div className="flex size-full flex-col items-center gap-1.5 p-2">
        <span className="flex size-5 items-center justify-center bg-secondary text-foreground">
          <AtSign className="size-3" strokeWidth={2} />
        </span>
        <span className="h-1 w-3/4 border border-border" />
        <span className="h-1 w-3/4 border border-border" />
        <span className="flex w-full items-center gap-1.5 bg-foreground p-0.5 pr-2">
          {thumb}
          <span className="h-1 flex-1 bg-background/60" />
        </span>
      </div>
    );
  }
  if (id === "site") {
    return (
      <div className="flex size-full flex-col">
        <div className="flex gap-1 border-b border-border px-1.5 py-1">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-1 rounded-full bg-border" />
          ))}
        </div>
        <div className="flex flex-1 gap-2 p-2">
          <span className="flex flex-1 flex-col gap-1">
            <span className="h-2 w-full bg-foreground/70" />
            <span className="h-1 w-3/4 bg-foreground/25" />
            <span className="h-1 w-2/3 bg-foreground/25" />
          </span>
          <span className="flex w-12 flex-col gap-1 bg-surface-light p-1">
            {/* eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture */}
            <img src={samplePhoto("succulent")} alt="" draggable={false} className="h-8 w-full object-cover" />
            <span className="h-2 w-full bg-surface-dark" />
          </span>
        </div>
      </div>
    );
  }
  return (
    <div className="flex size-full items-center justify-center bg-surface-light p-2 text-surface-dark">
      <svg viewBox={`0 0 ${qr.size} ${qr.size}`} className="size-full" shapeRendering="crispEdges">
        <path d={qr.path} fill="currentColor" />
      </svg>
    </div>
  );
}

export function EverywhereHero() {
  const t = useTranslations();
  const artboardRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLSpanElement>(null);
  const { beats, beat, playing, setPlaying } = useStoryBeats(STORY, LOOPS, true, "last");
  const aim = useAim(artboardRef, beat.cursor === "copy" ? copyRef : null, REST, beats);
  const price = usePrice();
  const total = usePrice(HERO_PRICE.amount * beat.orders);
  const qr = useMemo(() => qrPath(QR_TEXT), []);
  const selling = beat.step === 1;

  return (
    <WelcomeStage
      scene={SCENES[beat.step]}
      steps={[t("Onboarding.welcome.hero.acts.share"), t("Onboarding.welcome.hero.acts.sell")]}
      step={beat.step}
      playing={playing}
      onPlayingChange={setPlaying}
      artboardRef={artboardRef}
    >
      <SaleGlow on={beat.sold} style={{ left: 170, top: 110, width: 180, height: 160 }} />

      {/* The lines out, drawn as the link goes. */}
      <svg className="absolute inset-0 text-foreground/30" width={520} height={248}>
        {PLACES.map((place, index) => (
          <motion.line
            key={place.id}
            x1={place.start.x}
            y1={place.start.y}
            x2={place.end.x}
            y2={place.end.y}
            stroke="currentColor"
            strokeWidth={1}
            initial={false}
            animate={{ pathLength: beat.places ? 1 : 0, opacity: beat.places ? 1 : 0 }}
            transition={{ ...ENTER, delay: beat.places ? index * STAGGER : 0 }}
          />
        ))}
      </svg>

      {/* The places it goes. */}
      <AnimatePresence>
        {beat.places &&
          PLACES.map((place, index) => (
            <motion.div
              key={place.id}
              className="absolute overflow-hidden border border-border bg-card shadow-md"
              style={place.box}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ ...POP, delay: 0.2 + index * STAGGER }}
            >
              <Place id={place.id} qr={qr} />
            </motion.div>
          ))}
      </AnimatePresence>

      {/* The orders coming back, the newest one in flight. */}
      <AnimatePresence>
        {beat.orders > 0 && !beat.sold && (
          <motion.span
            key={beat.orders}
            className="absolute left-0 top-0 size-2 bg-acid"
            initial={{ x: PLACES[beat.orders - 1].end.x - 4, y: PLACES[beat.orders - 1].end.y - 4, opacity: 0 }}
            animate={{
              x: PLACES[beat.orders - 1].start.x - 4,
              y: PLACES[beat.orders - 1].start.y - 4,
              opacity: [0, 1, 1, 0],
            }}
            transition={{ duration: TRIP, ease: EASE_STANDARD }}
          />
        )}
      </AnimatePresence>

      {/* The product's page, live. */}
      <div className="absolute flex flex-col overflow-hidden border border-border bg-surface-light text-surface-dark shadow-lg" style={CARD}>
        <div className="relative h-21 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- static public asset in a drawn picture */}
          <img src={samplePhoto("succulent")} alt="" draggable={false} className="size-full object-cover" />
          <span className="absolute left-1.5 top-1.5 flex items-center gap-1 bg-surface-light px-1.5 py-0.5 font-inter text-xs font-medium">
            <span className="size-1.5 bg-surface-dark" />
            {t("Onboarding.welcome.hero.live")}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-2">
          <span className="font-inter text-xs font-semibold">{price}</span>
          <span className="mt-auto inline-flex h-6 items-center justify-center bg-surface-dark font-inter text-xs font-medium text-surface-light">
            {t("Onboarding.welcome.hero.buyNow")}
          </span>
        </div>
      </div>

      {/* Under the page: its link, then what it has sold. */}
      <div className="absolute inset-x-0 flex justify-center" style={{ top: CHIP_TOP }}>
        <AnimatePresence mode="wait" initial={false}>
          {selling ? (
            <motion.span
              key="sales"
              className="flex h-9 items-center gap-2 border border-border bg-card py-1 pl-1 pr-3 shadow-md"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={POP}
            >
              <span className="flex size-7 items-center justify-center bg-acid text-surface-dark">
                <ShoppingBag className="size-3.5" strokeWidth={2} />
              </span>
              <span className="flex flex-col">
                <span className="whitespace-nowrap font-inter text-xs text-muted-foreground">{t("Analytics.tiles.sales")}</span>
                <motion.span
                  key={beat.orders}
                  className="font-inter text-xs font-semibold text-foreground"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...POP, delay: TRIP }}
                >
                  +{total}
                </motion.span>
              </span>
            </motion.span>
          ) : (
            <motion.span
              key="link"
              className="flex h-7 items-center gap-2 border border-border bg-card pl-2.5 pr-1 font-inter text-xs font-medium text-foreground shadow-md"
              exit={{ opacity: 0 }}
            >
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
                {beat.copied ? <Check className="size-3" strokeWidth={3} /> : <Copy className="size-3" strokeWidth={2} />}
              </StoryButton>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <StoryCursor aim={aim} story={STORY} beats={beats} />
    </WelcomeStage>
  );
}
