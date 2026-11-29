import "./globals.css";
import Preloader from "../preloader/Preloader";
import { Geist_Mono } from "next/font/google";

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata = {
  title: "Invictoria — Technical Debate Competition Platform",
  description: "Invictoria technical debate competition platform.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={geistMono.variable}>
      <body>
        <Preloader />
        {children}
      </body>
    </html>
  );
}
