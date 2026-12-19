import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "OpenWidget AI — Build Your Own Widgets",
  description: "Describe a widget, get it instantly. OpenWidget AI turns a sentence into a Material 3 widget for your Android home screen. No account needed.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
