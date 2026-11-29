import "./globals.css";
import Preloader from "../preloader/Preloader";
import Header from "../src/components/site/Header";
import Footer from "../src/components/site/Footer";

export const metadata = {
  title: "Invictoria — Technical Debate Competition Platform",
  description:
    "Invictoria at IPDC, 4–5 December. Backend, frontend and database teams defend their decisions live on stage.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Preloader />
        <Header />
        <main className="min-h-screen">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
