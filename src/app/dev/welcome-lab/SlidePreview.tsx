"use client";

import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  iconNudgeLeftClass,
  infoTextClass,
  modalTitleClass,
  overlaySurfaceClass,
} from "@/components/ui/control-styles";
import { cn } from "@/lib/utils";

/** How many slides the flow has for a new seller (welcome, Terms, details). */
const SLIDES = 3;
/** The Terms step's place among them (0-based). */
const TERMS_INDEX = 1;

/**
 * The welcome flow's Terms slide as it stands in its dialog, drawn in place:
 * the same panel, title, progress, note under the summary and action row
 * (Modal and WelcomeFlow's classes), with the version under test where the
 * flow puts its summary. The buttons are a picture of the row (inert); "Open
 * in dialog" is the way to use them.
 */
export function SlidePreview({ width, children }: { width: number; children: ReactNode }) {
  const t = useTranslations();

  return (
    <div className={cn(overlaySurfaceClass, "flex w-full flex-col overflow-hidden p-6 pb-3")} style={{ maxWidth: width }}>
      <div className="mb-4">
        <h2 className={modalTitleClass}>{t("Onboarding.welcome.steps.terms.title")}</h2>
      </div>
      <div aria-hidden="true" className="mb-4 flex gap-1.5">
        {Array.from({ length: SLIDES }, (_, at) => (
          <span key={at} className={cn("h-1 flex-1", at <= TERMS_INDEX ? "bg-primary" : "bg-border")} />
        ))}
      </div>

      <div className="space-y-3 pb-1">
        {children}
        <p className={infoTextClass}>{t("Onboarding.welcome.terms.agreeNote")}</p>
      </div>

      <div inert className="-mx-6 mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border px-6 pt-2.5">
        <Button variant="ghost">
          <ArrowLeft className={cn("size-4", iconNudgeLeftClass)} aria-hidden />
          {t("Common.actions.back")}
        </Button>
        <Button>{t("Settings.legal.agreeButton")}</Button>
      </div>
    </div>
  );
}
