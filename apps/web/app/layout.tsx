import type { Metadata } from "next";
import "@/app/globals.css";
import Favicon from "@repo/brand-assets/logo.svg";

export const metadata: Metadata = {
  title: "Pídelo",
  description: "Donde encuentras todo al mejor precio.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="light" data-theme="light">
      <head>
        <link rel="icon" href={Favicon.src} sizes="any" />
      </head>
      <body className="antialiased bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
