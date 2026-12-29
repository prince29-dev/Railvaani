import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

// Body text uses Anek (loaded in page.tsx); Geist Mono is only for tool-call logs.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "Voice-first, multilingual Indian Railways assistant: live train status, direct and connecting trains.";

export const metadata: Metadata = {
  title: "RailVaani · रेलवाणी",
  description,
  applicationName: "RailVaani",
  appleWebApp: { capable: true, title: "RailVaani", statusBarStyle: "black-translucent" },
  openGraph: { title: "RailVaani · रेलवाणी", description, type: "website" },
  formatDetection: { telephone: false }, // stop phones turning train/PNR numbers into call links
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a3328",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}