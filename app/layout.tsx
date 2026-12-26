import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Rise } from "./landing/rise";
import { SITE } from "../registry/address.js";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/* a shared link shows app/opengraph-image.png, with the title and description of the page it's to */
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Dropling", template: "%s · Dropling" },
  description: "React components that show people where they are, what they picked and where it went.",
  openGraph: { type: "website", siteName: "Dropling" },
  twitter: { card: "summary_large_image" },
};

/* Runs before the first paint: the saved theme, or dark on a first visit,
   is set before anything shows, so the page never flashes the other
   one and the theme switch is drawn on the right side. A saved demo colour is
   applied the same way, except on the overview and the landing that shows it, which stay black and white
   (PlainColours keeps that right from then on). Keep the keys in step with THEME_KEY
   in engines/theme-switcher.js and ACCENT_KEY in app/docs/_shell/preferences.tsx. */
const THEME_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem("dl-theme");if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";if(t!=="light"&&t!=="dark")t="dark";d.setAttribute("data-dl-theme",t);if(location.pathname==="/"||location.pathname==="/overview")d.setAttribute("data-site-plain","");var a=JSON.parse(localStorage.getItem("dl-accent")||"null");if(a&&a.vars){for(var k in a.vars)if(k.indexOf("--dl-color-")===0)d.style.setProperty(k,a.vars[k]);d.setAttribute("data-site-accent",String(a.name))}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">{children}<Suspense><Rise /></Suspense></body>
    </html>
  );
}
