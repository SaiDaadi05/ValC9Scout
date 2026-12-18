import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { MatchProvider } from "@/components/MatchContext";
import { Shell } from "@/components/Shell";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: "ValC9Scout",
  description: "VALORANT match prep for coaches: opponent scouting, map tendencies, utility and Operator analytics.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable} antialiased`}>
      <body>
        <MatchProvider>
          <Shell>{children}</Shell>
        </MatchProvider>
      </body>
    </html>
  );
}
