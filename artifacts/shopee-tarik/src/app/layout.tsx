import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "API Center Sidiq",
  description: "Pintu internal untuk data affiliate Shopee via MCP",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="antialiased text-base">{children}</body>
    </html>
  );
}
