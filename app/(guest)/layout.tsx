import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "../globals.css";

const body = DM_Sans({ variable: "--font-body", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-display-grotesque", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "RSVP",
  robots: { index: false, follow: false },
};

/**
 * Guest-facing shell. Deliberately has none of the host's navigation — someone
 * opening an invite link should see the invite, not a way into the planner.
 */
export default function GuestLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col justify-center font-sans">
        <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:py-14">{children}</main>
      </body>
    </html>
  );
}
