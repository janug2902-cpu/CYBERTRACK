import { GeistSans } from "geist/font/sans";
import "./globals.css";
export const viewport = {
  themeColor: "#101010",
  width: "device-width",
  initialScale: 1,
};
export const metadata = {
  appleWebApp: {
    capable: true,
    title: "CyberTrack",
    statusBarStyle: "default",
  },
  icons: { apple: "/apple-touch-icon.png" },
  title: "CyberTrack — Learning workspace",
  description: "Plan, practice and track your cybersecurity learning.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.className}>
      <body>{children}</body>
    </html>
  );
}
