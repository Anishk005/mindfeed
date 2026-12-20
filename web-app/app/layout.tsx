
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://mindfeed-web.vercel.app"),

  title: "MindFeed – Less scrolling. More learning.",

  description:
    "Discover educational short videos based on your interests. Spend less time mindlessly scrolling and more time learning with MindFeed.",

  openGraph: {
    title: "MindFeed – Less scrolling. More learning.",
    description:
      "Turn your scrolling time into learning time with educational short videos.",
    url: "https://mindfeed-web.vercel.app/",
    siteName: "MindFeed",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "MindFeed – Less scrolling. More learning.",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "MindFeed – Less scrolling. More learning.",
    description:
      "Discover educational short videos based on your interests.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
