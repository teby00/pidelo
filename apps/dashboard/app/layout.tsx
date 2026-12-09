import type { Metadata } from "next";
import localFont from "next/font/local";
import "@repo/ui/globals.css";
import Favicon from "@repo/brand-assets/logo.svg";

const geistSans = localFont({
	src: "./fonts/GeistVF.woff",
	variable: "--font-geist-sans",
});
const geistMono = localFont({
	src: "./fonts/GeistMonoVF.woff",
	variable: "--font-geist-mono",
});

export const metadata: Metadata = {
	title: "Pídelo | Panel de administración",
	description:
		"Panel de administración de Pídelo, donde puedes gestionar tus productos, pedidos llevar tu negocio a la siguiente etapa.",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<head>
				<link rel="icon" href={Favicon.src} sizes="any" />
			</head>
			<body className={`${geistSans.variable} ${geistMono.variable}`}>
				{children}
			</body>
		</html>
	);
}
