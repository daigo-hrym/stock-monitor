import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "stock-thesis-monitor",
  description: "A local-first stock research and investment thesis monitor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
