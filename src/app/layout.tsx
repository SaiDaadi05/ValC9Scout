import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { MatchProvider } from "@/components/MatchContext";
import { Shell } from "@/components/Shell";
import "./globals.css";

// Barlow reads cleanly at small sizes; its condensed cut gives headings and big numbers a broadcast feel.
const body = Barlow({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const display = Barlow_Condensed({ variable: "--font-grotesk", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: "ValC9Scout",
  description: "VALORANT match prep for coaches: opponent scouting, map tendencies, utility and Operator analytics.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} antialiased`}>
      <body>
        <MatchProvider>
          <Shell>{children}</Shell>
        </MatchProvider>
      </body>
    </html>
  );
}
