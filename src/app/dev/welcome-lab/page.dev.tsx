import { notFound } from "next/navigation";
import { LabLoader } from "./LabLoader";

// The welcome lab (components/onboarding/WelcomeFlow): versions of the welcome
// slide's picture and of the Terms step's summary, each in its dialog, beside
// the shipped one. No account and no database. Dev-only: the route 404s in
// production builds.

export const metadata = { title: "Welcome lab: dev" };

export default function WelcomeLabPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <LabLoader />;
}
