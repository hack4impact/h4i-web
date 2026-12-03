import type { Metadata } from "next";
import localFont from "next/font/local";
import { Playfair_Display } from "next/font/google";
import "./globals.css";

const inclusiveSans = localFont({
  src: [
    { path: "./fonts/inclusive-sans-regular.woff2", style: "normal" },
    { path: "./fonts/inclusive-sans-italic.woff2", style: "italic" },
  ],
  variable: "--font-sans",
});

// Display face for Project Exchange titles (see --font-display).
const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["italic"],
  weight: ["600", "700"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: "Hack4Impact",
  description: "Volunteer Platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inclusiveSans.variable} ${playfair.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
