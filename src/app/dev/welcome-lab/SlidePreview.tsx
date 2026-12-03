"use client";

import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  iconNudgeLeftClass,
  iconNudgeRightClass,
  infoTextClass,
  modalTitleClass,
  overlaySurfaceClass,
} from "@/components/ui/control-styles";
import { cn } from "@/lib/utils";

/** The welcome flow's slides this lab has versions of. */
export type LabSlide = "welcome" | "terms";

/** How many slides the flow has for a new seller (welcome, Terms, details). */
const SLIDES = 3;

/**
 * One slide of the welcome flow as it stands in its dialog, drawn in place:
 * the same panel, title, progress, line under the picture and action row
 * (Modal and WelcomeFlow's classes), with the version under test where the
 * flow puts its picture or summary. The buttons are a picture of the row
 * (inert); "Open in dialog" is the way to use them.
 */
export function SlidePreview({ slide, width, children }: { slide: LabSlide; width: number; children: ReactNode }) {
  const t = useTranslations();
  const index = slide === "welcome" ? 0 : 1;

  return (
    <div className={cn(overlaySurfaceClass, "flex w-full flex-col overflow-hidden p-6 pb-3")} style={{ maxWidth: width }}>
      <div className="mb-4">
        <h2 className={modalTitleClass}>
          {t(slide === "welcome" ? "Onboarding.welcome.steps.welcome.title" : "Onboarding.welcome.steps.terms.title")}
        </h2>
      </div>
      <div aria-hidden="true" className="mb-4 flex gap-1.5">
        {Array.from({ length: SLIDES }, (_, at) => (
          <span key={at} className={cn("h-1 flex-1", at <= index ? "bg-primary" : "bg-border")} />
        ))}
      </div>

      {slide === "welcome" ? (
        <div className="space-y-4 pb-1">
          {children}
          <p className="text-center font-inter text-sm text-muted-foreground">{t("Onboarding.welcome.tagline")}</p>
        </div>
      ) : (
        <div className="space-y-3 pb-1">
          {children}
          <p className={infoTextClass}>{t("Onboarding.welcome.terms.agreeNote")}</p>
        </div>
      )}

      <div inert className="-mx-6 mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border px-6 pt-2.5">
        {slide === "welcome" ? (
          <Button className="ml-auto">
            {t("Onboarding.welcome.nav.next")}
            <ArrowRight className={cn("size-4", iconNudgeRightClass)} aria-hidden />
          </Button>
        ) : (
          <>
            <Button variant="ghost">
              <ArrowLeft className={cn("size-4", iconNudgeLeftClass)} aria-hidden />
              {t("Common.actions.back")}
            </Button>
            <Button>{t("Settings.legal.agreeButton")}</Button>
          </>
        )}
      </div>
    </div>
  );
}
