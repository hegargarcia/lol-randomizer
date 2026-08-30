import type { Metadata, Viewport } from "next";
import { Cinzel, DM_Sans } from "next/font/google";
import "./globals.css";

const display = Cinzel({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const sans = DM_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const title = "Panas Rift — LoL Team Randomizer";
const description = "Choose ten friends and generate fresh 5v5 League of Legends teams without repeat matchups.";

export const metadata: Metadata = {
  metadataBase: new URL("https://lol.panas.dev"),
  title,
  description,
  applicationName: "Panas Rift",
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url: "https://lol.panas.dev",
    siteName: "Panas Rift",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Panas Rift friend selector ready to randomize two League of Legends teams",
      },
    ],
  },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#07111d",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable}`}>{children}</body>
    </html>
  );
}
