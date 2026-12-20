import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "2027 Life OS — Personal Command Centre",
  description:
    "Minimalist personal life management and software engineering command centre for 2027.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans bg-[#f8f9fc] text-slate-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}
