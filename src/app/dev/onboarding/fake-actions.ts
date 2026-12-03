import { succeeded, type ActionState } from "@/lib/errors";
import { msg } from "@/i18n/types";

/**
 * Stand-ins for the welcome flow's server actions (acceptLegal, saveTaxInfo
 * and the contact code's send and confirm), for the dev pages that open the
 * real flow (/dev/onboarding, /dev/welcome-lab): a short wait so the pending
 * state is visible, then the real success copy. Nothing is saved.
 */

/** How long a faked save "takes" (ms). */
const FAKE_SAVE_MS = 600;

const settle = () => new Promise((resolve) => setTimeout(resolve, FAKE_SAVE_MS));

export async function fakeAccept(): Promise<ActionState> {
  await settle();
  return succeeded(msg("Settings.legal.success.termsAgreed"));
}

export async function fakeSave(): Promise<ActionState> {
  await settle();
  return succeeded(msg("Settings.tax.success.sellerDetailsSaved"));
}

export async function fakeSendCode(): Promise<ActionState> {
  await settle();
  return succeeded(
    msg("Settings.contactVerification.success.sent", { channel: "email", target: "your inbox" }),
  );
}

export async function fakeConfirmCode(): Promise<ActionState> {
  await settle();
  return succeeded(msg("Settings.contactVerification.success.confirmed", { channel: "email" }));
}

/** All four, spread onto a WelcomeFlow. */
export const FAKE_WELCOME_ACTIONS = {
  acceptAction: fakeAccept,
  saveAction: fakeSave,
  sendCodeAction: fakeSendCode,
  confirmCodeAction: fakeConfirmCode,
};
