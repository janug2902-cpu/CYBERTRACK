import { GeistSans } from "geist/font/sans";
import "./globals.css";
export const metadata = {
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
