import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Insulin Resistance Predictor",
  description: "KNN model interface for insulin resistance prediction.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
