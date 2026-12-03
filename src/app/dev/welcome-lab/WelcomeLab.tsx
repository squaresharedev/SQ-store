"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { infoTextClass } from "@/components/ui/control-styles";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { badgeClass, inkBadgeClass, pageShellClass } from "@/components/ui/surface-styles";
import { WelcomeFlow } from "@/components/onboarding/WelcomeFlow";
import { cn } from "@/lib/utils";
import { LabFitBadge } from "../lab-kit/controls";
import { LabLazy } from "../lab-kit/lazy";
import { FAKE_WELCOME_ACTIONS } from "../onboarding/fake-actions";
import { SlidePreview } from "./SlidePreview";
import { ALL_VERSIONS, HERO_VERSIONS, TERMS_VERSIONS, type LabVersion } from "./versions";

/** The widths a slide is drawn at: the dialog from `sm` up (modalSizeClass.xl),
 *  and a phone's bottom sheet. */
const FRAMES = { dialog: 576, phone: 390 } as const;
type Frame = keyof typeof FRAMES;

/** A tile's height before it has drawn, so a lazy tile holds its place (px). */
const TILE_HEIGHT = { welcome: 470, terms: 560 } as const;

/** How long a copy button says "Copied". */
const COPIED_MS = 1500;
const HASH_KEY = "option=";
const TAGS = new Set(ALL_VERSIONS.map((version) => version.tag));

/** The version a link points at, by its tag. */
function linkedVersion(): string | null {
  const at = window.location.hash.indexOf(HASH_KEY);
  const tag = at < 0 ? "" : decodeURIComponent(window.location.hash.slice(at + HASH_KEY.length));
  return TAGS.has(tag) ? tag : null;
}

/** What the real dialog opens with: a version in place of the shipped picture or summary. */
type DialogPick = { hero?: ReactNode; terms?: ReactNode };

function VersionTile({
  version,
  width,
  replay,
  picked,
  copied,
  onCopy,
  onOpen,
}: {
  version: LabVersion;
  width: number;
  replay: number;
  picked: boolean;
  copied: boolean;
  onCopy: () => void;
  onOpen: () => void;
}) {
  return (
    <article
      id={`option-${version.tag}`}
      data-lab-option={version.tag}
      className={cn("flex scroll-mt-6 flex-col gap-3 p-3", picked && "bg-muted ring-2 ring-foreground")}
      style={{ width: width + 24 }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">
          <span className="mr-1.5 tabular-nums text-muted-foreground">{version.tag}.</span>
          {version.name}
        </p>
        <span className="flex shrink-0 gap-1.5">
          {version.shipped && <span className={inkBadgeClass}>shipped</span>}
          <LabFitBadge fit={version.fit} />
        </span>
      </div>
      <p className={infoTextClass}>{version.note}</p>
      <LabLazy height={TILE_HEIGHT[version.slide]}>
        <SlidePreview key={replay} slide={version.slide} width={width}>
          {version.render()}
        </SlidePreview>
      </LabLazy>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={onOpen} data-lab-open={version.tag}>
          Open in dialog
        </Button>
        <Button type="button" variant="secondary" onClick={onCopy}>
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
    </article>
  );
}

/**
 * THE WELCOME LAB: versions of the welcome flow's first two slides side by
 * side, each drawn in its dialog (SlidePreview): six pictures for the welcome
 * (H1 to H6) and four layouts of the Terms summary (T1 to T4), the shipped
 * one first in each. Drawn at the dialog's width or a phone's; "Open in
 * dialog" runs the real flow with that version in it (saves faked). Words are
 * the app's own keys, so the lab is in the dashboard's language.
 */
export function WelcomeLab() {
  const [frame, setFrame] = useState<Frame>("dialog");
  const [replay, setReplay] = useState(0);
  const [picked, setPicked] = useState<string | null>(linkedVersion);
  const [copied, setCopied] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogPick | null>(null);
  // Stable, as WelcomeFlow asks of its onClose.
  const close = useCallback(() => setDialog(null), []);

  useEffect(() => {
    if (picked !== null) document.getElementById(`option-${picked}`)?.scrollIntoView({ block: "start" });
    // Only on arrival: a link lands on its version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copy = async (tag: string) => {
    window.history.replaceState(null, "", `#${HASH_KEY}${tag}`);
    setPicked(tag);
    await navigator.clipboard.writeText(window.location.href);
    setCopied(tag);
    window.setTimeout(() => setCopied(null), COPIED_MS);
  };

  const open = (version: LabVersion) => {
    setPicked(version.tag);
    setDialog(version.slide === "welcome" ? { hero: version.render() } : { terms: version.render() });
  };

  const group = (title: string, description: string, versions: readonly LabVersion[]) => (
    <section className="space-y-4" data-lab-group={versions[0]?.slide}>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className={infoTextClass}>{description}</p>
      </div>
      <div className="flex flex-wrap items-start gap-x-6 gap-y-10">
        {versions.map((version) => (
          <VersionTile
            key={version.tag}
            version={version}
            width={FRAMES[frame]}
            replay={replay}
            picked={picked === version.tag}
            copied={copied === version.tag}
            onCopy={() => copy(version.tag)}
            onOpen={() => open(version)}
          />
        ))}
      </div>
    </section>
  );

  return (
    <main className={cn(pageShellClass, "space-y-12")}>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl space-y-1">
          <h1 className="text-2xl font-semibold text-foreground">Welcome lab</h1>
          <p className="font-inter text-sm text-muted-foreground">
            Versions of the welcome flow&apos;s first two slides, each in its dialog. The shipped one leads each row.
            Every picture plays twice and rests on its finished frame; Replay starts them all again. Open in dialog
            runs the real flow with that version (saves are faked). The words are the app&apos;s own, so this page
            is in your dashboard language.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            ariaLabel="Frame"
            value={frame}
            options={[
              { value: "dialog", label: "Dialog" },
              { value: "phone", label: "Phone" },
            ]}
            onChange={setFrame}
          />
          <Button type="button" variant="secondary" onClick={() => setReplay((count) => count + 1)} data-lab-replay>
            Replay
          </Button>
        </div>
      </header>

      {group(
        "Welcome slide",
        "What Square Share does, as a picture. Each stands on the same black stage, with its steps and a pause control underneath.",
        HERO_VERSIONS,
      )}
      {group(
        "Terms step",
        "The short version of the Terms, word for word the same in each; only the layout changes. Agreeing never waits on reading.",
        TERMS_VERSIONS,
      )}

      <p className={cn(badgeClass, "inline-block")}>
        Pick by tag (H1 to H6, T1 to T4); Copy link opens this page on that version.
      </p>

      <WelcomeFlow
        open={dialog !== null}
        onClose={close}
        includeTermsStep
        includeSellerStep
        seller={{ businessName: "", address: "", email: "" }}
        emailVerified={false}
        verificationOn={false}
        hero={dialog?.hero}
        terms={dialog?.terms}
        {...FAKE_WELCOME_ACTIONS}
      />
    </main>
  );
}
