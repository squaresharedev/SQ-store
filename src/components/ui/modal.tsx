"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  helpTextClass,
  modalActionsClass,
  modalPlacementClass,
  modalSizeClass,
  modalTitleClass,
  overlayCloseButtonClass,
  overlayScrimClass,
  overlaySurfaceClass,
} from "@/components/ui/control-styles";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Marks a control that sits BESIDE what a dialog is for (a motion story's
 * play/pause), so opening the dialog never lands focus on it, the way it never
 * lands on the close button. Still in the Tab order. Spread it on the control:
 * `{...SKIP_INITIAL_FOCUS}`.
 */
export const SKIP_INITIAL_FOCUS = { "data-skip-initial-focus": "" } as const;

export type ModalSize = keyof typeof modalSizeClass;
export type ModalPlacement = keyof typeof modalPlacementClass;

/**
 * Lightweight accessible modal dialog. Renders nothing when closed. On mobile
 * it's a bottom sheet (full-width); from `sm` up it's a centered
 * card. Esc and backdrop-click close it, focus is moved in on open and trapped,
 * and background scroll is locked.
 *
 * THE BLUR TEST (styles.md §8.14): blurred, a dialog should still say what it
 * is for. Give it a `visual` (the thing it is about, or a HeroMark), a title
 * of a few words, at most one sentence of `description`, and end it on a
 * `ModalActions` row with one primary button.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  visual,
  size = "md",
  children,
  className,
  initialFocus = "first-control",
  dismissible = true,
  themeVars,
  placement = "center",
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /**
   * The dialog's central element, set above the title: a HeroMark, or the
   * thing the dialog is about (a product photo, a QR code). With one, the
   * header centres under it.
   */
  visual?: React.ReactNode;
  /** The card's width from `sm` up (modalSizeClass). */
  size?: ModalSize;
  children: React.ReactNode;
  className?: string;
  /**
   * False while the dialog is asking for something that must not be walked
   * past (the welcome flow's terms step): no close button, and neither Esc nor
   * the backdrop closes it. The dialog's own controls are the only way on.
   */
  dismissible?: boolean;
  /**
   * Where focus lands on open. `first-control` (the default) is the first
   * thing in the dialog that is not the close button: right for a form whose
   * first field is a text box. `dialog` focuses the panel itself, which does
   * nothing on Space or Enter: right when the first control is one a stray
   * keystroke would ACT on (a radio that records a choice, a destructive
   * button), so the person has to reach it on purpose.
   */
  initialFocus?: "first-control" | "dialog";
  /**
   * CSS variables for the dialog, for one opened on a SELLER's page: pass
   * storefrontOverlayVars (components/product-page/product-page-maps.ts) and
   * the panel, its text and its hairlines take the shop's ink, so a dark shop
   * gets a dark dialog rather than a white card punched into it.
   */
  themeVars?: React.CSSProperties;
  /** Where it opens from `sm` up (modalPlacementClass): a centred card, or a
   *  full-height panel at the right edge. Below `sm` both are a bottom sheet. */
  placement?: ModalPlacement;
  /** Kept in view at the panel's foot while the rest scrolls (a cart's total
   *  and its checkout button). */
  footer?: React.ReactNode;
}) {
  const t = useTranslations("Common.actions");
  const panelRef = React.useRef<HTMLDivElement>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  const descId = React.useId();

  // The latest `onClose`, read at the moment Escape is pressed rather than
  // captured when the open effect runs. Callers routinely pass an inline
  // function (a new identity on every render), and having the effect depend on
  // it made a stable dialog tear itself down and set itself up again on EVERY
  // re-render of its parent, i.e. on every keystroke in a form inside it. Each
  // cycle restored focus to whatever opened the dialog and then stole it back
  // into the dialog, so a person typing lost the field after one character:
  // the rest of what they typed (and every Space) went to the page behind.
  const onCloseRef = React.useRef(onClose);
  // Same reasoning: whether Escape may close is read when it is pressed.
  const dismissibleRef = React.useRef(dismissible);
  React.useEffect(() => {
    onCloseRef.current = onClose;
    dismissibleRef.current = dismissible;
  });

  // `document` exists on the client's very first (hydration) render, not just
  // after mount, so branching on it directly would make that render disagree
  // with the server's (which always sees `document === undefined`) whenever
  // `open` starts `true` — a hydration mismatch. Gating on a state flag that
  // only flips in an effect keeps the hydration render's output (null)
  // identical on both sides; the portal appears a tick later, post-mount.
  const [mounted, setMounted] = React.useState(false);
  // The one deliberate setState-in-effect: flipping this after mount IS the
  // point (see above), and it runs once, so there is no cascade to avoid.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    // `mounted` as well as `open`: the panel is only in the DOM once `mounted`
    // has flipped (see above), so a dialog that STARTS open would otherwise
    // run this with `panelRef.current === null`, never move focus in, and
    // register a Tab trap that bails on `!panel` for its whole life.
    if (!open || !mounted) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus into the dialog, but NEVER onto the close (X) button: it is
    // always the first focusable element in DOM order (it renders before
    // `children`), so an unqualified "focus the first focusable thing" put
    // Space and Enter one keystroke away from dismissing every modal in the
    // app the instant it opened, before a person had touched anything. The
    // first REAL control (a form field, a button that does something) is
    // where typing or pressing Space should land; failing that (an
    // alert-style modal with only a close button and prose), fall back to the
    // panel itself, which is inert to both keys and still moves a screen
    // reader's focus into the dialog.
    const panel = panelRef.current;
    const target =
      initialFocus === "dialog"
        ? panel
        : (Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).find(
            (el) => el !== closeButtonRef.current && !el.hasAttribute("data-skip-initial-focus"),
          ) ?? panel);
    // preventScroll: focusing must never scroll the document behind a dialog
    // that is fixed to the viewport and has nothing to scroll into view.
    target?.focus({ preventScroll: true });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (dismissibleRef.current) onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      // Simple focus trap.
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
    // Only values that are stable for the life of one open dialog belong here
    // (`initialFocus` is a literal). Anything that changes per render, like
    // `onClose`, re-runs the cleanup, which moves focus: see onCloseRef above.
  }, [open, mounted, initialFocus]);

  if (!open || !mounted) return null;

  // Portalled to `document.body` rather than rendered in place: a caller
  // opened from inside another `<form>` (the product form's shipping modal
  // is the first case) would otherwise nest this modal's own `<form>` inside
  // it, which is invalid HTML and breaks both forms' submit handling. The
  // overlay was always positioned `fixed` relative to the viewport, never to
  // its DOM parent, so moving it has no visual effect for any existing caller.
  return createPortal(
    <div className={cn("fixed inset-0 z-50 flex", modalPlacementClass[placement].overlay)} style={themeVars}>
      <div
        aria-hidden
        onClick={dismissible ? onClose : undefined}
        className={overlayScrimClass}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        // Only a fallback focus target (see the open effect) when the dialog
        // has no other focusable control; not a stop on the normal Tab path
        // once real content is in it, which is what -1 signals.
        tabIndex={-1}
        // React bubbles a portalled child's synthetic events through the REACT
        // tree, not the DOM tree it actually rendered into — so a `<form>`
        // inside this panel would otherwise still reach an ancestor form's
        // own `onSubmit` (which typically calls `preventDefault()` for ITS
        // OWN submission), silently swallowing this one before its `action`
        // ever runs. Stopping it here makes every modal a self-contained
        // event boundary, regardless of where it happens to be opened from.
        onSubmit={(event) => event.stopPropagation()}
        className={cn(
          overlaySurfaceClass,
          "relative z-10 w-full overflow-y-auto p-6",
          modalPlacementClass[placement].panel,
          footer && "flex flex-col pb-0",
          modalSizeClass[size],
          className,
        )}
      >
        <div
          className={cn(
            "mb-4 flex gap-4",
            // Under a visual the words centre with it, and the close button
            // leaves the row for the corner (below).
            visual ? "flex-col items-center text-center" : "items-start justify-between",
          )}
        >
          {visual}
          <div>
            <h2 id={titleId} className={modalTitleClass}>
              {title}
            </h2>
            {description && (
              <p
                id={descId}
                // wrap-anywhere: a sentence naming an address (the invite's
                // "We've emailed ...") must break the address before it pushes
                // a phone-width sheet sideways. Ordinary words never break.
                className={cn(helpTextClass, "mt-1 wrap-anywhere")}
              >
                {description}
              </p>
            )}
          </div>
          {dismissible && (
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className={cn(
                overlayCloseButtonClass,
                // The same spot either way: 1.5 in from the panel's padding.
                visual ? "absolute right-4.5 top-4.5" : "-mr-1.5 -mt-1.5",
              )}
            >
              <X className="size-5" aria-hidden />
            </button>
          )}
        </div>
        {footer ? <div className="flex-1">{children}</div> : children}
        {footer && (
          // Pinned to the panel's foot while the content above scrolls under
          // it; the panel's own colour, so nothing shows through.
          <div className="sticky bottom-0 -mx-6 mt-4 border-t border-border bg-popover px-6 py-4">{footer}</div>
        )}
        {/* A phone's sheet runs to the bottom edge: clear the home indicator.
            Its own element, because a padding utility on the panel would
            replace the panel's bottom padding rather than add to it. */}
        <div aria-hidden className={cn("pb-safe shrink-0 sm:hidden", footer && "bg-popover")} />
      </div>
    </div>,
    document.body,
  );
}

/**
 * The row a dialog ends on (modalActionsClass). Put the quiet action first and
 * the primary one last: it lands on top on a phone and at the far end from
 * `sm` up.
 */
export function ModalActions({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn(modalActionsClass, className)}>{children}</div>;
}
