import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT", "WONK"],
  display: "swap",
});

export const metadata: Metadata = {
  // `||`, not `??` — an empty-string env var (e.g. a Vercel variable added
  // with no value) must fall back too, not construct `new URL("")` and crash
  // the build. `??` only catches null/undefined, not "".
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://nexacoreai.net"
  ),
  title: {
    default: "NexaCore AI — AI Receptionist for Home-Service Businesses",
    template: "%s | NexaCore AI",
  },
  description:
    "NexaCore AI answers your calls, qualifies leads, books jobs, follows up with prospects, and connects customers to your team — 24/7.",
  openGraph: {
    title: "NexaCore AI — AI Receptionist for Home-Service Businesses",
    description:
      "Never let another customer call go unanswered. NexaCore AI answers calls, books appointments, and keeps your front office running around the clock.",
    siteName: "NexaCore AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NexaCore AI — AI Receptionist for Home-Service Businesses",
    description:
      "Never let another customer call go unanswered. NexaCore AI answers calls, books appointments, and keeps your front office running around the clock.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
