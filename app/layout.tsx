import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Fashion AI Workbench",
  description: "A Gemini-powered fashion content studio for apparel image, video, prompt, and batch workflows."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
