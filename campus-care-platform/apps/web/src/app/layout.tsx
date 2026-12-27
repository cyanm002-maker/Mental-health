import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/literata/wght.css";
import "./globals.css";
import { Shell } from "@/components/shell";

export const metadata: Metadata = {
  title: { default: "CampusCare", template: "%s | CampusCare" },
  description:
    "Anonymous peer support, stories of setbacks and a private planner for students in India. Not therapy, diagnosis or an emergency service.",
};
export const viewport: Viewport = { themeColor: "#f7f4ed" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
