import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Cricket Coach — Real-Time Batting Biomechanics",
  description:
    "Live camera pose analysis, 5-second shot capture, and annotated form-correction coaching for cricket batters.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-emerald-500/30">
        {children}
      </body>
    </html>
  );
}
