# Ideas to build later

Things we decided to build, or want to, and have not. Each says what exists today, what was learned, and where the earlier work can be recovered.

## A picture for the welcome slide

**Today:** the welcome flow's first slide is its title, the progress bars and one line, "Give every product its own page, and share it anywhere." The motion graphic that stood above that line was taken out, with all its code.

**What it is for:** the first thing a new seller sees should show what Square Share does, better and prettier than a sentence: a product gets its own page, the page is shared, it sells. Visual inspiration is squareshare.eu.

**What the first rounds taught us**
- The **black stage was rejected.** Start from white: the dialog's own surface.
- **Purple at most once**, and small: a square, an order marker, a full stop.
- **Keep it clean.** If an element is not needed for the visual or the function, it goes: no dot grid, no captions naming the steps, no frames or shadows around the stage. A small pause control in a corner is the one thing that must stay (motion running past five seconds has to be stoppable, WCAG 2.2.2).
- The Terms step is settled: the icon rows (T1) stay. The alternatives (grid, tabs, cards) remain in `/dev/welcome-lab`.

**Directions tried, on white (never committed, so this list is all that is left)**

| | What it showed | Verdict |
| --- | --- | --- |
| One card | A product card builds, steps aside, a hairline runs to its link, the link is copied, Buy now, and an order comes in under it with one small purple square | The pick: the only one with page, link and sale in a sparse picture |
| The words | "Design. Share. Sell." in ink, each lit as a square of products does it; purple only on the last full stop | Strong, but needs the font fix below |
| One square | Grey pixels gather into a square, clear to the product, name and price, Buy now turns to Paid | Calmest; no sharing step, no purple |
| The path | Product, link, sale as three points on a line with their words; a small purple square runs the line | Clean; the words need the font fix too |
| The counter | The product page beside a sales total that climbs as Buy now is pressed | Says sell, not share |

**Directions tried, on black.** Three acts as one cursor story, any website becoming a store, one link going out to a chat, a bio, a site and a QR code, the buyer's phone, a poster of the three words, and a wall of drifting products. They are in git history at commit `c0310035` ("version fixes"): `src/components/onboarding/WelcomeVisuals.tsx` and `src/app/dev/welcome-lab/heroes/`.

**Building it**
- Draw on a fixed artboard (520 by 248) and scale it to the dialog's width, so a phone sees the same composition smaller. The scaling hook and the story code are in `WelcomeVisuals.tsx` at `c0310035`.
- Play the story twice, then rest on its finished frame. Under reduced motion open on that frame and never move by itself. Everything but the pause control is `aria-hidden`: the slide's line says it in words.
- Drive it with `useStoryBeats` (`src/components/ui/story-motion.tsx`). Its `rest: "last"` option and the `SKIP_INITIAL_FOCUS` marker on `StoryPlayToggle` (so a dialog opening never lands focus on the pause control) were removed with the picture and are in `c0310035`. Bring them back with it.
- Words are i18n keys. The removed `Onboarding.welcome.hero.*` keys (`buyNow`, `live`, `linkCopied`, `product`, `newOrder`, `acts.design/share/sell`) are in `messages/*/onboarding.json` at `c0310035`. The play and pause words are `Products.buyButton.demo`, which the welcome scope in `src/i18n/scopes.ts` will need again.
- Real product photos are in `public/sample-storefront`.
- **Font gap:** display type set in Space Grotesk loses Ě, Ę and Ľ in the dashboard, because the app's font file is Latin only. Its Latin Extended half is loaded for storefront boards only (`src/app/fonts/pairing-faces.ts`). Any version that sets the slogan in display type needs it loaded for the dashboard too.
- Put versions in a lab (`/dev/welcome-lab`, with `LabFitBadge` and `#option=TAG` links) before one ships, and check every language: some words run much longer than the English.
