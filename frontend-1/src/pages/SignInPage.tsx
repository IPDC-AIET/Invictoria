import React, { useState } from "react";
<<<<<<< HEAD
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { EMAIL_PATTERN, EMAIL_TITLE, isValidEmail } from "@/utils/validation";
import { getAuthSession, getDashboardPathForRole, loginAccount } from "@/utils/auth";
=======
import { Link, useNavigate } from "react-router-dom";
>>>>>>> 6b6b4ee5b178a3e08b6a7b5322f54a32941b41d7
import styles from "./SignInPage.module.css";

export default function SignInPage() {
  const navigate = useNavigate();
<<<<<<< HEAD
  const location = useLocation();
  const existingSession = getAuthSession();
  const registeredEmail =
    (location.state as { registeredEmail?: string } | null)?.registeredEmail ?? "";

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState(registeredEmail);
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  if (existingSession?.user) {
    return <Navigate to={getDashboardPathForRole(existingSession.user.role)} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError("Please enter a valid email address (e.g. abcd@gmail.com).");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const session = await loginAccount({ email, password, rememberMe });
      navigate(session.redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
=======
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Sign in attempt with:", { email, rememberMe });
>>>>>>> 6b6b4ee5b178a3e08b6a7b5322f54a32941b41d7
  };

  const marqueeWords = [
    "Design",
    "Craft",
    "Code",
    "Passion",
    "Build",
    "Teamwork",
    "Test",
    "Together",
    "Launch",
    "Impact",
    "Evolve",
    "Dream",
    "Think",
    "Vision",
    "Design",
    "Craft",
    "Code",
  ];

  return (
    <div className={styles.pageContainer}>
      {/* 1. Header / Navigation */}
      <header className={styles.header}>
        {/* Left: IPDC Logo */}
        <Link to="/" className={styles.logoWrap}>
          <img
            src="/logo.png"
            alt="IPDC Logo"
            className={styles.logoImg}
            onError={(e) => {
              e.currentTarget.style.display = "none";
              const fallback = document.getElementById("ipdc-logo-fallback-signin");
              if (fallback) fallback.style.display = "flex";
            }}
          />
          <div
            id="ipdc-logo-fallback-signin"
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

        {/* Right: Register Button with Orange/Coral Dot */}
        <div>
<<<<<<< HEAD
          <Link to="/register" className={styles.registerBtn}>
=======
          <Link
            to="/register"
            className={styles.registerBtn}
          >
>>>>>>> 6b6b4ee5b178a3e08b6a7b5322f54a32941b41d7
            <span>Register NOW</span>
            <span className={styles.registerDot} />
          </Link>
        </div>
      </header>

      {/* 2. Main Content (Two-Column Layout) */}
      <main className={styles.mainContent}>
        {/* Left Column: Brand Hero & Orca Banner */}
        <div className={styles.leftCol}>
          <h1 className={styles.mainHeading}>
            Welcome
            <br />
            Back.
          </h1>

          <p className={styles.leadText}>
            Sign in to continue your journey
            <br />
            with us.
          </p>

          {/* Asymmetric Orca Banner with Floating Badge */}
          <div className={styles.bannerContainer}>
            <img
              src="/orca-leap.jpg"
              alt="Orca leaping out of water"
              className={styles.bannerImg}
              onError={(e) => {
                e.currentTarget.src =
                  "/leaping-killer-whale-orca-orcinus-generative-ai_21085-26221.avif";
              }}
            />

            {/* Floating "✦ Stronger Together" Pill Badge */}
            <div className={styles.floatingBadge}>
              <span className={styles.starIcon}>✦</span>
              <span>Stronger Together</span>
            </div>
          </div>
        </div>

        {/* Right Column: Sign In Card */}
        <div className={styles.rightCol}>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Sign In</h2>
            <p className={styles.cardSubtitle}>
              Enter your details to access your account.
            </p>

<<<<<<< HEAD
            {registeredEmail && !error && (
              <p
                role="status"
                style={{
                  color: "#166534",
                  backgroundColor: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: "12px",
                  padding: "10px 14px",
                  fontSize: "13px",
                  fontWeight: 600,
                  marginBottom: "16px",
                }}
              >
                Account created! Enter your password to sign in.
              </p>
            )}

=======
>>>>>>> 6b6b4ee5b178a3e08b6a7b5322f54a32941b41d7
            <form onSubmit={handleSubmit}>
              {/* Email Field */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>Email Address</label>
                <div className={styles.inputWrap}>
                  <svg
                    className={styles.fieldIcon}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <input
                    type="email"
                    required
<<<<<<< HEAD
                    pattern={EMAIL_PATTERN}
                    title={EMAIL_TITLE}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
=======
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
>>>>>>> 6b6b4ee5b178a3e08b6a7b5322f54a32941b41d7
                    className={styles.input}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>Password</label>
                <div className={styles.inputWrap}>
                  <svg
                    className={styles.fieldIcon}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
<<<<<<< HEAD
                    placeholder="Enter your password"
=======
                    placeholder="••••••••"
>>>>>>> 6b6b4ee5b178a3e08b6a7b5322f54a32941b41d7
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={styles.input}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={styles.toggleEyeBtn}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <svg
                        className={styles.fieldIcon}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    ) : (
                      <svg
                        className={styles.fieldIcon}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line x1="2" x2="22" y1="2" y2="22" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className={styles.optionsRow}>
                <label className={styles.rememberLabel}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className={styles.checkbox}
                  />
                  <span>Remember me</span>
                </label>
                <Link to="/forgot-password" className={styles.forgotLink}>
                  Forgot password?
                </Link>
              </div>

<<<<<<< HEAD
              {error && (
                <p
                  role="alert"
                  aria-live="polite"
                  style={{
                    color: "#ba1a1a",
                    fontSize: "13px",
                    fontWeight: 600,
                    marginTop: "12px",
                    marginBottom: 0,
                  }}
                >
                  {error}
                </p>
              )}

              {/* Submit Button */}
              <button type="submit" disabled={isLoading} className={styles.submitBtn}>
                <span>{isLoading ? "Signing In..." : "Sign In"}</span>
=======
              {/* Submit Button */}
              <button type="submit" className={styles.submitBtn}>
                <span>Sign In</span>
>>>>>>> 6b6b4ee5b178a3e08b6a7b5322f54a32941b41d7
                <span className={styles.submitArrow}>→</span>
              </button>
            </form>

            {/* Horizontal "or" Divider */}
            <div className={styles.dividerRow}>
              <div className={styles.dividerLine} />
              <span className={styles.dividerText}>or</span>
              <div className={styles.dividerLine} />
            </div>

            {/* Continue with Google Button */}
            <button
              type="button"
              className={styles.googleBtn}
              onClick={() => {
                console.log("Continue with Google clicked");
              }}
            >
              <svg className={styles.googleIcon} viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27a7.22 7.22 0 0 1 0-4.54V6.58H1.25a11.98 11.98 0 0 0 0 10.84l4.03-3.15Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Switch to Register */}
            <p className={styles.registerText}>
              Don’t have an account?{" "}
              <Link to="/register" className={styles.registerLink}>
                Register now
              </Link>
            </p>
          </div>
        </div>
      </main>

      {/* 3. Bottom Marquee Ribbon */}
      <footer className={styles.marqueeFooter}>
        <div className={styles.marqueeBadge}>N</div>
        <div className={styles.marqueeTrack}>
          {marqueeWords.map((word, idx) => (
            <React.Fragment key={idx}>
              <span>{word}</span>
              {idx < marqueeWords.length - 1 && (
                <span className={styles.marqueeDot}>•</span>
              )}
            </React.Fragment>
          ))}
        </div>
      </footer>
    </div>
  );
}
