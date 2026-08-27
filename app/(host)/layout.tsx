import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import Link from "next/link";
import "../globals.css";

const body = DM_Sans({ variable: "--font-body", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-display-grotesque", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Confetti — plan your events",
  description: "Pick an event, get the full plan, and track every guest, gift and detail.",
};

export default function HostLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <header className="sticky top-0 z-30 border-b border-line-soft bg-bg/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-6">
            <Link href="/" className="group flex items-baseline gap-1">
              <span className="display-sm text-[20px] transition-colors group-hover:text-accent">Confetti</span>
              <span className="h-[7px] w-[7px] rounded-full bg-accent" />
            </Link>
            <Link
              href="/events/new"
              className="rounded-lg bg-accent px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-accent-deep active:scale-[0.98]"
            >
              Plan something
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-6 sm:py-12">{children}</main>
        <footer className="border-t border-line-soft py-6 text-center text-xs text-faint">
          Confetti · your plans, stored on this machine
        </footer>
      </body>
    </html>
  );
}
