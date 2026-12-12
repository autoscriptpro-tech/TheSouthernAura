import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "THE SOUTHERN AURA — Influencer Event & Attendance Portal",
  description:
    "Exclusive QR-based influencer event registration, digital pass, and live attendance system for THE SOUTHERN AURA.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-red-600/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
