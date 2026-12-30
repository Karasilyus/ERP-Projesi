import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ERP Platformu",
  description: "Çok kiracılı ERP platformu",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
