import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HomeSathi AI — Daily Home, Kitchen & Kids Companion",
  description:
    "Multilingual voice-powered AI assistant for homemakers: smart cooking & leftovers, kids teaching & quizzes, family routines, and daily life innovations.",
};

export const viewport: Viewport = {
  themeColor: "#D96B43",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-cream-50 text-[#26201B] min-h-screen overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
