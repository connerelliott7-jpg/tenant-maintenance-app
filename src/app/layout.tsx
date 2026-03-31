import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Maintenance Request | 1517 Brookbank Ave",
  description:
    "Submit a maintenance request for Unit A or Unit B at 1517 Brookbank Ave, Charleston, SC 29412.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
