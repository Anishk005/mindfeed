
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

const mindFeedDescription =
  "MindFeed helps you discover educational short videos based on your interests. Turn everyday scrolling into an opportunity to learn new skills and ideas.";

export const metadata: Metadata = {
  metadataBase: new URL("https://mindfeed-web.vercel.app"),

  title: "MindFeed – Less scrolling. More learning.",

  description: mindFeedDescription,

  openGraph: {
    title: "MindFeed – Less scrolling. More learning.",
    description: mindFeedDescription,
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
    description: mindFeedDescription,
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
