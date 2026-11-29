import "./globals.css";

export const metadata = {
  title: "Invictoria — Technical Debate Competition",
  description: "IPDC technical debate competition platform",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
