import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Strawberry Express",
  description: "Personal sports dashboard. Sample data until Garmin and Strava are connected.",
  applicationName: "Strawberry Express",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Strawberry Express", statusBarStyle: "default" },
  icons: { icon: "/assets/strawberry.svg", apple: "/assets/strawberry.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#D54855",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
