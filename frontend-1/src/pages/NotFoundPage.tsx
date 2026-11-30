

import React from "react";
import { Link } from "react-router-dom";
import { getAuthSession, getDashboardPathForRole } from "@/utils/auth";
import styles from "./NotFoundPage.module.css";

export default function NotFound() {
  const session = getAuthSession();
  const ctaPath = session?.user
    ? getDashboardPathForRole(session.user.role)
    : "/register";
  const ctaLabel = session?.user ? "Dashboard" : "Register NOW";
  return (
    <div className={styles.pageContainer}>
      {/* Subtle Background Decorative Contour Curves */}
      <svg
        className={styles.bgSvg}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        fill="none"
      >
        {/* Top-left subtle curved flowing lines */}
        <path
          d="M-50,60 C200,90 350,140 550,110 C750,80 900,10 1100,20"
          stroke="#E8E2D5"
          strokeWidth="1.2"
          fill="none"
        />
        <path
          d="M-80,110 C180,130 320,200 500,180 C680,160 850,70 1050,60"
          stroke="#EFE9DC"
          strokeWidth="1"
          fill="none"
        />

        {/* Top-right sweeping curve behind Register button & 4 */}
        <path
          d="M850,-40 C1000,100 1200,160 1480,180"
          stroke="#E6DFD2"
          strokeWidth="1.2"
          fill="none"
        />
        <path
          d="M980,-20 C1120,130 1300,190 1520,210"
          stroke="#ECE5D9"
          strokeWidth="1"
          fill="none"
        />

        {/* Bottom undulating contoured layered waves */}
        <path
          d="M-100,740 Q250,690 600,790 T1500,750 L1500,950 L-100,950 Z"
          fill="url(#bottom-wave-grad-1)"
        />
        <path
          d="M-100,740 Q250,690 600,790 T1500,750"
          stroke="#E4DCD0"
          strokeWidth="1.2"
          fill="none"
        />

        <path
          d="M-100,810 Q350,770 800,840 T1550,810 L1550,950 L-100,950 Z"
          fill="url(#bottom-wave-grad-2)"
        />
        <path
          d="M-100,810 Q350,770 800,840 T1550,810"
          stroke="#DFD7CA"
          strokeWidth="1.2"
          fill="none"
        />

        <defs>
          <linearGradient id="bottom-wave-grad-1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F4EFE6" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ECE5DA" stopOpacity="0.7" />
          </linearGradient>
          <linearGradient id="bottom-wave-grad-2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EDE5D8" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#E5DCCE" stopOpacity="0.9" />
          </linearGradient>
        </defs>
      </svg>

      {/* Header / Navbar */}
      <header className={styles.header}>
        {/* Left: IPDC Logo */}
        <Link to="/" className={styles.logoWrap}>
          <img
            src="/logo.png"
            alt="IPDC Logo"
            className={styles.logoImg}
            onError={(e) => {
              e.currentTarget.style.display = "none";
              const fallback = document.getElementById("ipdc-text-logo");
              if (fallback) fallback.style.display = "flex";
            }}
          />
          <div
            id="ipdc-text-logo"
            style={{
              display: "none",
              fontWeight: 900,
              fontSize: "24px",
              letterSpacing: "-0.04em",
              color: "#000",
            }}
          >
            IPDC
          </div>
        </Link>

        {/* Center: Navigation Links */}
        <nav className={styles.nav}>
          <Link to="/" className={styles.navLink}>
            Home
          </Link>
          <Link to="/timeline" className={styles.navLink}>
            Timeline
          </Link>
          <Link to="/about" className={styles.navLink}>
            About
          </Link>
          <Link to="/leaderboard" className={styles.navLink}>
            Leaderboard
          </Link>
        </nav>

        {/* Right: Dashboard / Register Button */}
        <div>
          <Link
            to={ctaPath}
            className={styles.registerBtn}
          >
            <span>{ctaLabel}</span>
            <span className={styles.registerDot} />
          </Link>
        </div>
      </header>

      {/* Main 404 Hero Content */}
      <main className={styles.main}>
        {/* 4 [Orca] 4 Row */}
        <div className={styles.heroRow}>
          {/* Left "4" */}
          <span className={styles.bigFour}>4</span>

          {/* Middle Orca Image (replacing 0) */}
          <div className={styles.orcaSquircle}>
            <img
              src="/orca-spyhop.webp"
              alt="Orca spyhopping"
              className={styles.orcaImg}
            />
          </div>

          {/* Right "4" */}
          <span className={styles.bigFour}>4</span>
        </div>

        {/* Page Not Found Headline */}
        <h1 className={styles.title}>Page Not Found</h1>

        {/* Subtitle / Description */}
        <p className={styles.subtitle}>
          Looks like the page you’re looking for
          <br /> doesn’t exist or has been moved.
        </p>

        {/* Return Home Pill Button */}
        <div className={styles.ctaWrap}>
          <Link to="/" className={styles.returnBtn}>
            {/* Home Icon */}
            <svg className={styles.homeIcon} viewBox="0 0 24 24">
              <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
            </svg>

            {/* Vertical Divider */}
            <span className={styles.divider} />

            <span>Return Home</span>

            {/* Right Arrow */}
            <span className={styles.arrowIcon}>→</span>
          </Link>
        </div>
      </main>

      {/* Spacer to balance vertical centering */}
      <footer className={styles.footerSpacer} />
    </div>
  );
}
