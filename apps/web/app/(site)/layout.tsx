import { Header } from "@/components/header";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Header />
      <main className="mt-4 mb-8 min-h-full mx-auto max-w-5xl">{children}</main>
    </>
  );
}
