import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shortscut | Launch Video & Social Content Agency",
  description:
    "We create launch videos and social content for fast-growing tech startups and established brands. Over 4 billion organic views generated.",
  icons: {
    icon: "https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a851d167f3a6e12e2431d0b_Favicon%20White.png",
    apple: "https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a851d167f3a6e12e2431d0b_Favicon%20White.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="w-mod-js">
      <head>
        <link rel="preconnect" href="https://cdn.prod.website-files.com" />
        <link
          rel="stylesheet"
          href="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/css/shortscut-staging.webflow.shared.3a3ba6809.min.css"
        />
        <link rel="stylesheet" href="/shortscut-embeds.css" />
      </head>
      <body
        className="body"
        data-barba="wrapper"
        data-navigation-status="is-closed"
        data-scroll-time="0"
      >
        {children}

        {/* Global page transitions, GSAP & ScrollTrigger */}
        <Script
          src="https://cdn.jsdelivr.net/npm/@barba/core"
          strategy="beforeInteractive"
        />
        <Script
          src="https://d3e54v103j8qbb.cloudfront.net/js/jquery-3.5.1.min.dc5e7f18c8.js?site=6a4dd6efc88389b48f5bdd17"
          strategy="beforeInteractive"
        />
        <Script
          src="https://cdn.prod.website-files.com/gsap/3.15.0/gsap.min.js"
          strategy="beforeInteractive"
        />
        <Script
          src="https://cdn.prod.website-files.com/gsap/3.15.0/ScrollTrigger.min.js"
          strategy="beforeInteractive"
        />
        <Script
          src="https://cdn.prod.website-files.com/gsap/3.15.0/SplitText.min.js"
          strategy="beforeInteractive"
        />
        <Script
          src="https://cdn.prod.website-files.com/gsap/3.15.0/CustomEase.min.js"
          strategy="beforeInteractive"
        />
        <Script
          src="https://cdn.prod.website-files.com/gsap/3.15.0/Flip.min.js"
          strategy="beforeInteractive"
        />
        <Script
          src="https://cdn.jsdelivr.net/npm/lenis@1.3.26/dist/lenis.min.js"
          strategy="afterInteractive"
        />
        <Script
          src="/odyn-bundle.js"
          strategy="afterInteractive"
        />
        <Script
          src="/shortscut-init.js"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
