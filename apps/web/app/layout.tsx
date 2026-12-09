import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "CaptureLens — Procurement intelligence",
  description: "Evidence-led federal contract capture decisions.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
