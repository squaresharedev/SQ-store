/**
 * WelcomeFlow: the dashboard's first-visit dialog.
 *
 * What these pin: the slides and their ways out (a welcome, the Terms, then
 * the seller details form); the Terms as a gate that cannot be walked past (no
 * skip, no close, no Esc until agreed) that posts exactly the version shown,
 * with no scrolling asked first; every way out landing on Overview (onClose),
 * the guided tour never started for the seller; the seller step posting EXACTLY the three
 * trader-identity fields (the save action writes only what it is sent, so a
 * stray fourth key here would blank a column the step never showed); and the
 * code box when the address still has to be proven.
 */

import type { ComponentProps } from "react";
import { describe, it, expect, vi, beforeAll, afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen, cleanup, waitFor, within } from "../setup/render";
import { msg } from "@/i18n/types";
import { LEGAL_LINKS } from "@/lib/legal/links";
import { LEGAL_VERSION } from "@/lib/settings/constants";

afterEach(cleanup);

// jsdom does not implement window.matchMedia; motion's reduced-motion hook reads it.
beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

const mockRefresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: mockRefresh }),
  usePathname: () => "/dashboard",
  useSearchParams: () => new URLSearchParams(),
}));

// The real module is a "use server" file over the Supabase server client. The
// flow only needs the references as defaults; every test injects its own.
vi.mock("@/lib/settings/actions", () => ({
  acceptLegal: vi.fn(),
  saveTaxInfo: vi.fn(),
}));
vi.mock("@/lib/contact-verification/actions", () => ({
  sendContactCode: vi.fn(),
  confirmContactCode: vi.fn(),
}));

// Steps swap instantly under reduced motion, so no test waits on an exit
// animation that jsdom never finishes.
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  useReducedMotion: () => true,
}));

const { WelcomeFlow } = await import("@/components/onboarding/WelcomeFlow");

type Props = ComponentProps<typeof WelcomeFlow>;

const TERMS_DIALOG = "Our Terms of Service";
const AGREE = "I have read and agree to the Terms";

function renderFlow(overrides: Partial<Props> = {}) {
  const props: Props = {
    open: true,
    onClose: vi.fn(),
    includeTermsStep: true,
    includeSellerStep: true,
    seller: { businessName: "", address: "", email: "" },
    emailVerified: false,
    verificationOn: false,
    acceptAction: vi.fn(async () => ({ success: msg("Settings.legal.success.termsAgreed") })),
    saveAction: vi.fn(async () => ({ success: msg("Settings.tax.success.sellerDetailsSaved") })),
    sendCodeAction: vi.fn(async () => ({
      success: msg("Settings.contactVerification.success.sent", {
        channel: "email",
        target: "hello@studio.eu",
      }),
    })),
    confirmCodeAction: vi.fn(async () => ({
      success: msg("Settings.contactVerification.success.confirmed", { channel: "email" }),
    })),
    ...overrides,
  };
  render(<WelcomeFlow {...props} />);
  return props;
}

type User = ReturnType<typeof userEvent.setup>;

/** From the welcome slide to the Terms. */
async function toTermsStep(user: User) {
  await user.click(screen.getByRole("button", { name: "Next" }));
  return screen.getByRole("dialog", { name: TERMS_DIALOG });
}

const SELLER_DIALOG = "Add your seller details";

/** Agree to the Terms; lands on the seller details. */
async function agreeToTerms(user: User) {
  await user.click(screen.getByRole("button", { name: AGREE }));
  return screen.findByRole("dialog", { name: SELLER_DIALOG });
}

/** Welcome, the Terms, then the form. */
async function toSellerStep(user: User) {
  await toTermsStep(user);
  return agreeToTerms(user);
}

async function fillSellerDetails(user: User) {
  const dialog = screen.getByRole("dialog", { name: "Add your seller details" });
  await user.type(within(dialog).getByLabelText("Your name or business name"), "Welcome Studio");
  await user.type(within(dialog).getByLabelText("Business address"), "12 Market Street");
  await user.type(within(dialog).getByLabelText("Contact email"), "hello@studio.eu");
}

describe("WelcomeFlow", () => {
  it("opens on a welcome slide that is a picture and one line, not a list", () => {
    renderFlow();
    const dialog = screen.getByRole("dialog", { name: "Welcome to Square Share" });
    expect(within(dialog).getByRole("progressbar", { name: "Step 1 of 3" })).toBeInTheDocument();
    expect(
      within(dialog).getByText("Give every product its own page, and share it anywhere."),
    ).toBeInTheDocument();
    // The picture's own words, hidden from assistive tech like the rest of it:
    // under reduced motion it rests on its last frame, the story complete
    // (a product page live, its link copied, an order in).
    expect(dialog).toHaveTextContent(/Live.*Potted succulent.*Buy now.*Link copied.*New order/);
    // No list of steps to read before anything can be done.
    expect(within(dialog).queryByRole("list")).toBeNull();
    expect(within(dialog).queryByText("Add a product")).toBeNull();
  });

  it("goes from the Terms straight to the details, and back again carries on", async () => {
    const user = userEvent.setup();
    renderFlow();
    await toTermsStep(user);
    const dialog = await agreeToTerms(user);
    expect(within(dialog).getByRole("progressbar", { name: "Step 3 of 3" })).toBeInTheDocument();

    // Back to the Terms: already agreed, so it simply carries on.
    await user.click(within(dialog).getByRole("button", { name: "Back" }));
    const terms = screen.getByRole("dialog", { name: TERMS_DIALOG });
    expect(within(terms).queryByRole("button", { name: AGREE })).toBeNull();
    await user.click(within(terms).getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("dialog", { name: SELLER_DIALOG })).toBeInTheDocument();
  });

  it("skips all of onboarding from the first slide once the Terms are on file", async () => {
    const user = userEvent.setup();
    const props = renderFlow({ includeTermsStep: false });
    await user.click(screen.getByRole("button", { name: "Skip onboarding" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("offers Skip onboarding on every slide after the Terms", async () => {
    const user = userEvent.setup();
    const props = renderFlow();
    await toTermsStep(user);
    const seller = await agreeToTerms(user);
    await user.click(within(seller).getByRole("button", { name: "Skip onboarding" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("posts exactly the three trader-identity fields, then lands on Overview", async () => {
    const user = userEvent.setup();
    const props = renderFlow();
    await toSellerStep(user);
    expect(screen.getByRole("progressbar", { name: "Step 3 of 3" })).toBeInTheDocument();

    const save = () => screen.getByRole("button", { name: "Save and continue" });
    expect(save()).toBeDisabled();
    await fillSellerDetails(user);
    expect(save()).toBeEnabled();
    await user.click(save());

    await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
    const formData = vi.mocked(props.saveAction!).mock.calls[0]![1];
    expect([...formData.keys()].sort()).toEqual([
      "seller_address",
      "seller_email",
      "tax_business_name",
    ]);
    expect(formData.get("tax_business_name")).toBe("Welcome Studio");
    // Overview renders the checklist and the gate on the server; saveTaxInfo
    // revalidates it (lib/settings/actions.ts), which re-renders the page in
    // the action's own response, so no second render is asked for.
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("asks for the code the save sent, and a right one ends the dialog", async () => {
    const user = userEvent.setup();
    const props = renderFlow({ verificationOn: true });
    await toSellerStep(user);
    await fillSellerDetails(user);
    await user.click(screen.getByRole("button", { name: "Save and continue" }));

    const dialog = screen.getByRole("dialog", { name: "Add your seller details" });
    expect(
      await within(dialog).findByText("Enter the 8-digit code we emailed to hello@studio.eu."),
    ).toBeInTheDocument();
    // Waiting on the code is not the end of the dialog.
    expect(props.onClose).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText("Confirmation code"), "12345678");
    await waitFor(() => expect(props.confirmCodeAction).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
  });

  it("still asks for the code when the page refreshes with the new address first", async () => {
    // A save refreshes the page, so the server's new `seller` prop (already
    // holding the address just saved) can land before the save result is
    // handled. "Did the address change?" must not be asked of that prop.
    const user = userEvent.setup();
    const base = {
      open: true,
      onClose: vi.fn(),
      includeTermsStep: false,
      includeSellerStep: true,
      seller: { businessName: "", address: "", email: "" },
      emailVerified: false,
      verificationOn: true,
      sendCodeAction: vi.fn(),
      confirmCodeAction: vi.fn(),
    } satisfies Partial<Props>;
    let refreshWithSaved = () => {};
    const saveAction = vi.fn(async () => {
      refreshWithSaved();
      return { success: msg("Settings.tax.success.sellerDetailsSaved") };
    });
    const view = render(<WelcomeFlow {...base} saveAction={saveAction} />);
    refreshWithSaved = () =>
      view.rerender(
        <WelcomeFlow
          {...base}
          saveAction={saveAction}
          seller={{ businessName: "Welcome Studio", address: "12 Market Street", email: "hello@studio.eu" }}
        />,
      );

    await user.click(screen.getByRole("button", { name: "Next" }));
    await fillSellerDetails(user);
    await user.click(screen.getByRole("button", { name: "Save and continue" }));

    const dialog = screen.getByRole("dialog", { name: "Add your seller details" });
    expect(
      await within(dialog).findByText("Enter the 8-digit code we emailed to hello@studio.eu."),
    ).toBeInTheDocument();
  });

  it("fixes a mistyped address from beside the code box, and sends the code to the fixed one", async () => {
    const user = userEvent.setup();
    const props = renderFlow({ verificationOn: true });
    await toSellerStep(user);
    const dialog = screen.getByRole("dialog", { name: "Add your seller details" });
    await user.type(within(dialog).getByLabelText("Your name or business name"), "Welcome Studio");
    await user.type(within(dialog).getByLabelText("Business address"), "12 Market Street");
    await user.type(within(dialog).getByLabelText("Contact email"), "hello@studoi.eu");
    await user.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(
      await within(dialog).findByText("Enter the 8-digit code we emailed to hello@studoi.eu."),
    ).toBeInTheDocument();

    // Straight into the field, the typo selected, so typing replaces it. (An
    // email input reports no selection offsets, so what is checked is that
    // the field selected itself.)
    const select = vi.spyOn(HTMLInputElement.prototype, "select");
    await user.click(within(dialog).getByRole("button", { name: "Wrong address? Change it" }));
    const field = within(dialog).getByLabelText<HTMLInputElement>("Contact email");
    expect(field).toHaveFocus();
    expect(select.mock.contexts).toEqual([field]);
    select.mockRestore();
    expect(field).toHaveValue("hello@studoi.eu");
    // Everything else typed is still there.
    expect(within(dialog).getByLabelText("Your name or business name")).toHaveValue("Welcome Studio");

    await user.clear(field);
    await user.type(field, "hello@studio.eu");
    await user.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(
      await within(dialog).findByText("Enter the 8-digit code we emailed to hello@studio.eu."),
    ).toBeInTheDocument();
    expect(vi.mocked(props.saveAction!).mock.calls[1]![1].get("seller_email")).toBe("hello@studio.eu");
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("goes Back from the code like every other step, and a save with the same address still waits for its code", async () => {
    const user = userEvent.setup();
    renderFlow({ verificationOn: true });
    await toSellerStep(user);
    await fillSellerDetails(user);
    await user.click(screen.getByRole("button", { name: "Save and continue" }));
    const dialog = screen.getByRole("dialog", { name: "Add your seller details" });
    await within(dialog).findByText("Enter the 8-digit code we emailed to hello@studio.eu.");

    await user.click(within(dialog).getByRole("button", { name: "Back" }));
    await user.type(within(dialog).getByLabelText("Business address"), ", Ghent");
    await user.click(screen.getByRole("button", { name: "Save and continue" }));
    // The code the first save sent is still the one to type: no "Send code".
    expect(
      await within(dialog).findByText("Enter the 8-digit code we emailed to hello@studio.eu."),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Confirmation code")).toBeInTheDocument();
  });

  it("asks again for proof of a proven address changed and then changed back", async () => {
    // Changing it dropped the proof on the server, even though this dialog's
    // `emailVerified` (from when it opened) still says it is proven.
    const user = userEvent.setup();
    const props = renderFlow({
      verificationOn: true,
      includeTermsStep: false,
      seller: { businessName: "Welcome Studio", address: "12 Market Street", email: "hello@studio.eu" },
      emailVerified: true,
    });
    await user.click(screen.getByRole("button", { name: "Next" }));
    const dialog = screen.getByRole("dialog", { name: "Add your seller details" });
    const email = within(dialog).getByLabelText("Contact email");
    await user.clear(email);
    await user.type(email, "hello@studoi.eu");
    await user.click(screen.getByRole("button", { name: "Save and continue" }));
    await within(dialog).findByText("Enter the 8-digit code we emailed to hello@studoi.eu.");

    await user.click(within(dialog).getByRole("button", { name: "Wrong address? Change it" }));
    const field = within(dialog).getByLabelText("Contact email");
    await user.clear(field);
    await user.type(field, "hello@studio.eu");
    await user.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(
      await within(dialog).findByText("Enter the 8-digit code we emailed to hello@studio.eu."),
    ).toBeInTheDocument();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("lets a seller carry on without the code, with a new one a click away", async () => {
    const user = userEvent.setup();
    const props = renderFlow({ verificationOn: true });
    await toSellerStep(user);
    await fillSellerDetails(user);
    await user.click(screen.getByRole("button", { name: "Save and continue" }));

    const dialog = screen.getByRole("dialog", { name: "Add your seller details" });
    await user.click(await within(dialog).findByRole("button", { name: "Send a new code" }));
    await waitFor(() => expect(props.sendCodeAction).toHaveBeenCalledTimes(1));

    // The way on says what it defers, rather than a plain "Continue".
    expect(within(dialog).queryByRole("button", { name: "Continue" })).toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Confirm later" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("lets a seller skip just the details", async () => {
    const user = userEvent.setup();
    const props = renderFlow();
    await toSellerStep(user);
    await user.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(props.saveAction).not.toHaveBeenCalled();
  });

  it("with details already on file, the Terms are the last slide and Continue ends it", async () => {
    const user = userEvent.setup();
    const props = renderFlow({ includeSellerStep: false });
    expect(screen.getByRole("progressbar", { name: "Step 1 of 2" })).toBeInTheDocument();
    await toTermsStep(user);
    await user.click(screen.getByRole("button", { name: AGREE }));

    const terms = screen.getByRole("dialog", { name: TERMS_DIALOG });
    await user.click(await within(terms).findByRole("button", { name: "Continue" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("with the Terms already agreed, has no terms step at all", async () => {
    const user = userEvent.setup();
    renderFlow({ includeTermsStep: false });
    expect(screen.getByRole("progressbar", { name: "Step 1 of 2" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("dialog", { name: SELLER_DIALOG })).toBeInTheDocument();
  });

  it("with nothing left to ask, the welcome itself is the way in", async () => {
    const user = userEvent.setup();
    const props = renderFlow({ includeTermsStep: false, includeSellerStep: false });
    await user.click(screen.getByRole("button", { name: "Get started" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});

describe("WelcomeFlow: the Terms", () => {
  it("shows the short version with the full Terms one click away", async () => {
    const user = userEvent.setup();
    renderFlow();
    const dialog = await toTermsStep(user);
    expect(within(dialog).getByRole("progressbar", { name: "Step 2 of 3" })).toBeInTheDocument();

    const summary = within(dialog).getByRole("region", { name: "Terms of Service, short version" });
    expect(within(summary).getByRole("heading", { name: "Selling" })).toBeInTheDocument();

    const full = within(dialog).getByRole("link", { name: /read the full terms of service/i });
    expect(full).toHaveAttribute("href", `https://squareshare.eu/terms/v/${LEGAL_VERSION}/`);
    expect(full).toHaveAttribute("target", "_blank");
    expect(full).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("lets the seller agree without scrolling the summary first", async () => {
    const user = userEvent.setup();
    const props = renderFlow();
    const dialog = await toTermsStep(user);
    const agree = within(dialog).getByRole("button", { name: AGREE });
    expect(agree).toBeEnabled();
    expect(agree).toHaveAccessibleDescription(/records the date and this version/i);
    expect(props.acceptAction).not.toHaveBeenCalled();
  });

  it("records the agreement with exactly the version shown, then moves on", async () => {
    const user = userEvent.setup();
    const props = renderFlow();
    await toTermsStep(user);
    await agreeToTerms(user);

    expect(props.acceptAction).toHaveBeenCalledTimes(1);
    const formData = vi.mocked(props.acceptAction!).mock.calls[0]![1];
    expect([...formData.keys()]).toEqual(["version"]);
    expect(formData.get("version")).toBe(LEGAL_VERSION);
    // Agreeing is not the end of onboarding, and not a way out of it.
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("cannot be walked past: no skip, no close button, and Esc does nothing", async () => {
    const user = userEvent.setup();
    const props = renderFlow();

    // Not from the welcome slide either: skipping there would skip the Terms.
    const welcome = screen.getByRole("dialog", { name: "Welcome to Square Share" });
    expect(within(welcome).queryByRole("button", { name: "Skip onboarding" })).toBeNull();
    expect(within(welcome).queryByRole("button", { name: "Close" })).toBeNull();
    await user.keyboard("{Escape}");

    const terms = await toTermsStep(user);
    expect(within(terms).queryByRole("button", { name: "Skip onboarding" })).toBeNull();
    expect(within(terms).queryByRole("button", { name: "Close" })).toBeNull();
    await user.keyboard("{Escape}");

    expect(props.onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: TERMS_DIALOG })).toBeInTheDocument();
  });

  it("opens the ways out once agreed", async () => {
    const user = userEvent.setup();
    const props = renderFlow();
    await toTermsStep(user);
    const seller = await agreeToTerms(user);

    expect(within(seller).getByRole("button", { name: "Close" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("stays on the Terms, gate shut, when the agreement could not be recorded", async () => {
    const user = userEvent.setup();
    const props = renderFlow({
      acceptAction: vi.fn(async () => ({
        error: { code: "server_error" as const, message: msg("Errors.form.saveFailed") },
      })),
    });
    await toTermsStep(user);
    await user.click(screen.getByRole("button", { name: AGREE }));

    await waitFor(() => expect(props.acceptAction).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("dialog", { name: TERMS_DIALOG })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skip onboarding" })).toBeNull();
    await user.keyboard("{Escape}");
    expect(props.onClose).not.toHaveBeenCalled();
  });
});
