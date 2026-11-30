import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SocketProvider } from "@/components/SocketProvider";

export const metadata: Metadata = {
  title: {
    default: "ColorPlay — Virtual Coin Color Prediction",
    template: "%s | ColorPlay",
  },
  description:
    "A premium virtual-coin color prediction gaming platform. Demo only — no real money, no deposits, no cash prizes.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#07090f",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <SocketProvider>{children}</SocketProvider>
      </body>
    </html>
  );
}
