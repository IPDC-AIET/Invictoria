"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { usePageTransition } from "@/components/PageTransitionOverlay";
import {
  getAuthSession,
  getDashboardPathForRole,
  loginAccount,
  registerAccount,
} from "@/utils/auth";
import {
  EMAIL_PATTERN,
  EMAIL_TITLE,
  PHONE_PATTERN,
  PHONE_TITLE,
  isValidEmail,
  isValidPhone,
  sanitizePhoneInput,
} from "@/utils/validation";

export type AuthMode = "signin" | "signup";

export interface AuthSwitchProps {
  initialMode?: AuthMode;
}

type SignUpFormState = {
  fullName: string;
  email: string;
  usn: string;
  department: string;
  contactNumber: string;
  password: string;
  confirmPassword: string;
};

const EMPTY_SIGNUP: SignUpFormState = {
  fullName: "",
  email: "",
  usn: "",
  department: "",
  contactNumber: "",
  password: "",
  confirmPassword: "",
};

export default function AuthSwitch({ initialMode = "signin" }: AuthSwitchProps) {
  const { transitionTo } = usePageTransition();
  const location = useLocation();
  const existingSession = getAuthSession();
  const registeredEmail =
    (location.state as { registeredEmail?: string } | null)?.registeredEmail ?? "";

  const [isSignUp, setIsSignUp] = useState(initialMode === "signup");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync controlled mode from route
    setIsSignUp(initialMode === "signup");
  }, [initialMode]);

  // Sign-in state
  const [signInEmail, setSignInEmail] = useState(registeredEmail);
  const [signInPassword, setSignInPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [signInLoading, setSignInLoading] = useState(false);
  const [signInError, setSignInError] = useState("");
  const [signInNotice, setSignInNotice] = useState(
    registeredEmail ? "Account created. Sign in with your credentials." : ""
  );

  // Sign-up state
  const [signUpForm, setSignUpForm] = useState<SignUpFormState>(EMPTY_SIGNUP);
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [signUpLoading, setSignUpLoading] = useState(false);
  const [signUpError, setSignUpError] = useState("");

  if (existingSession?.user) {
    return <Navigate to={getDashboardPathForRole(existingSession.user.role)} replace />;
  }

  const updateSignUpField =
    (key: keyof SignUpFormState) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue =
        key === "contactNumber"
          ? sanitizePhoneInput(event.target.value)
          : event.target.value;
      setSignUpForm((prev) => ({ ...prev, [key]: nextValue }));
      setSignUpError("");
    };

  const handleSignInSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidEmail(signInEmail)) {
      setSignInError("Please enter a valid email address (e.g. abcd@gmail.com).");
      return;
    }

    setSignInLoading(true);
    setSignInError("");
    setSignInNotice("");

    try {
      const session = await loginAccount({
        email: signInEmail,
        password: signInPassword,
        rememberMe,
      });
      transitionTo(session.redirectTo, { replace: true });
    } catch (err) {
      setSignInError(
        err instanceof Error ? err.message : "Sign in failed. Please try again."
      );
    } finally {
      setSignInLoading(false);
    }
  };

  const handleSignUpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isValidEmail(signUpForm.email)) {
      setSignUpError("Please enter a valid email address (e.g. abcd@gmail.com).");
      return;
    }

    if (!isValidPhone(signUpForm.contactNumber)) {
      setSignUpError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (signUpForm.password !== signUpForm.confirmPassword) {
      setSignUpError("Passwords do not match.");
      return;
    }

    setSignUpLoading(true);
    setSignUpError("");

    try {
      await registerAccount({
        fullName: signUpForm.fullName,
        email: signUpForm.email,
        usn: signUpForm.usn,
        department: signUpForm.department,
        contactNumber: signUpForm.contactNumber,
        password: signUpForm.password,
      });
      setSignInEmail(signUpForm.email.trim());
      setSignInPassword("");
      setSignInNotice("Account created! Sign in with your credentials.");
      setSignUpForm(EMPTY_SIGNUP);
      setIsSignUp(false);
    } catch (err) {
      setSignUpError(
        err instanceof Error ? err.message : "Could not create account."
      );
    } finally {
      setSignUpLoading(false);
    }
  };

  return (
    <div className="auth-switch">
      <style>{`
        .auth-switch,
        .auth-switch * {
          box-sizing: border-box;
        }

        .auth-switch {
          font-family: 'Gt Standard', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          background-color: #fefcf6;
          color: #161716;
          min-height: 100vh;
          width: 100%;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: stretch;
          padding: 0;
          position: relative;
          overflow: hidden;
        }

        .auth-topbar {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          z-index: 20;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 28px;
          pointer-events: none;
        }

        .auth-brand {
          pointer-events: auto;
          display: inline-flex;
          align-items: center;
          padding: 0;
          background: transparent;
          text-decoration: none;
          transition: opacity 0.2s ease;
        }

        .auth-brand:hover {
          opacity: 0.85;
        }

        .auth-brand-logo {
          height: 36px;
          width: auto;
          object-fit: contain;
          display: block;
          transition: filter 0.6s cubic-bezier(0.625, 0.05, 0, 1) 0.25s;
        }

        .auth-brand-logo.is-light {
          filter: invert(1) brightness(2);
        }

        .auth-back-link {
          pointer-events: auto;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 4px;
          background-color: #eae9e5;
          color: #161716;
          text-decoration: none;
          font-size: 14px;
          font-weight: 600;
          letter-spacing: -0.01em;
          box-shadow: 0 0 0 1px #0000001a;
          transition: background-color 450ms cubic-bezier(0.625, 0.05, 0, 1),
            color 450ms cubic-bezier(0.625, 0.05, 0, 1);
        }

        .auth-back-link:hover {
          background-color: #ff4500;
          color: #fefcf6;
        }

        .auth-container {
          position: relative;
          width: 100%;
          min-height: 100vh;
          height: 100vh;
          background-color: #fefcf6;
          overflow: hidden;
        }

        .auth-forms-container {
          position: absolute;
          width: 100%;
          height: 100%;
          top: 0;
          left: 0;
        }

        .auth-signin-signup {
          position: absolute;
          top: 50%;
          transform: translate(-50%, -50%);
          left: 75%;
          width: 50%;
          transition: 1s 0.55s cubic-bezier(0.625, 0.05, 0, 1);
          display: grid;
          grid-template-columns: 1fr;
          z-index: 5;
        }

        .auth-form {
          display: flex;
          align-items: stretch;
          justify-content: center;
          flex-direction: column;
          width: 100%;
          max-width: 460px;
          margin: 0 auto;
          padding: 2rem 1.5rem;
          transition: all 0.25s 0.5s;
          overflow: hidden;
          grid-column: 1 / 2;
          grid-row: 1 / 2;
        }

        .auth-form.sign-up-form {
          opacity: 0;
          z-index: 1;
          pointer-events: none;
        }

        .auth-form.sign-in-form {
          opacity: 1;
          z-index: 2;
          pointer-events: all;
        }

        .auth-kicker {
          font-family: 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 12px;
          font-weight: 500;
          letter-spacing: 0.02em;
          text-transform: uppercase;
          color: #817f79;
          margin-bottom: 6px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .auth-kicker-dot {
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background-color: #ff4500;
        }

        .auth-title {
          font-size: 32px;
          color: #161716;
          margin: 0 0 14px 0;
          font-weight: 700;
          line-height: 1.05;
          letter-spacing: -0.03em;
        }

        .auth-alert {
          font-size: 13px;
          font-weight: 600;
          line-height: 1.4;
          padding: 10px 12px;
          border-radius: 4px;
          margin-bottom: 10px;
        }

        .auth-alert-error {
          background-color: #ffdad6;
          color: #410002;
          border: 1px solid #ba1a1a;
        }

        .auth-alert-notice {
          background-color: #eae9e5;
          color: #161716;
          border: 1px solid #cccccc;
        }

        .auth-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .auth-field {
          width: 100%;
          margin: 5px 0;
        }

        .auth-input-wrap {
          width: 100%;
          background-color: #eae9e5;
          height: 44px;
          border-radius: 4px;
          border: 1px solid #cccccc;
          display: flex;
          align-items: center;
          padding: 0 10px;
          gap: 8px;
          transition: background-color 0.2s, box-shadow 0.2s, border-color 0.2s;
        }

        .auth-input-wrap:focus-within {
          background-color: #fefcf6;
          border-color: #161716;
          box-shadow: 0 0 0 0.125em #ff4500;
        }

        .auth-input-icon {
          color: #817f79;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .auth-input {
          background: transparent;
          outline: none;
          border: none;
          font-weight: 600;
          font-size: 14.5px;
          letter-spacing: -0.01em;
          color: #161716;
          width: 100%;
          min-width: 0;
        }

        .auth-input::placeholder {
          color: #817f79;
          font-weight: 500;
        }

        .auth-eye-btn {
          background: transparent;
          border: none;
          padding: 4px;
          cursor: pointer;
          color: #817f79;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
        }

        .auth-eye-btn:hover {
          color: #161716;
        }

        .auth-row-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin: 10px 0 6px;
          font-size: 13.5px;
          font-weight: 600;
          color: #817f79;
        }

        .auth-checkbox-label {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          color: #161716;
        }

        .auth-checkbox {
          accent-color: #ff4500;
          width: 15px;
          height: 15px;
          cursor: pointer;
        }

        .auth-btn {
          width: 100%;
          background-color: #eae9e5;
          border: 1px solid #cccccc;
          outline: none;
          height: 48px;
          border-radius: 4px;
          color: #161716;
          font-weight: 600;
          font-size: 16px;
          letter-spacing: -0.01em;
          margin-top: 10px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: background-color 450ms cubic-bezier(0.625, 0.05, 0, 1),
            color 450ms cubic-bezier(0.625, 0.05, 0, 1),
            border-color 450ms cubic-bezier(0.625, 0.05, 0, 1),
            transform 150ms ease;
        }

        .auth-btn:hover:not(:disabled) {
          background-color: #ff4500;
          border-color: #ff4500;
          color: #fefcf6;
        }

        .auth-btn:active:not(:disabled) {
          transform: scale(0.97, 0.94);
        }

        .auth-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .auth-panels-container {
          position: absolute;
          height: 100%;
          width: 100%;
          top: 0;
          left: 0;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          pointer-events: none;
        }

        .auth-panel {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          text-align: left;
          z-index: 6;
        }

        .auth-left-panel {
          pointer-events: all;
          padding: 3rem 16% 3rem 10%;
        }

        .auth-right-panel {
          pointer-events: none;
          padding: 3rem 10% 3rem 16%;
        }

        .auth-panel .auth-content {
          color: #fefcf6;
          transition: transform 0.9s cubic-bezier(0.625, 0.05, 0, 1);
          transition-delay: 0.35s;
        }

        .auth-panel-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-family: 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 12px;
          font-weight: 500;
          letter-spacing: 0.02em;
          color: #fefcf6;
          border: 1px solid #817f79;
          border-radius: 9999px;
          padding: 4px 10px;
          margin-bottom: 16px;
        }

        .auth-panel h3 {
          font-weight: 700;
          line-height: 1.02;
          font-size: 36px;
          letter-spacing: -0.03em;
          margin: 0 0 12px 0;
          color: #fefcf6;
        }

        .auth-panel p {
          font-size: 16px;
          line-height: 1.45;
          font-weight: 500;
          color: #cccccc;
          margin: 0 0 22px 0;
        }

        .auth-btn-transparent {
          background-color: transparent;
          border: 1px solid #fefcf6;
          border-radius: 4px;
          color: #fefcf6;
          height: 40px;
          padding: 0 18px;
          font-weight: 600;
          font-size: 15px;
          letter-spacing: -0.01em;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: background-color 450ms cubic-bezier(0.625, 0.05, 0, 1),
            border-color 450ms cubic-bezier(0.625, 0.05, 0, 1),
            color 450ms cubic-bezier(0.625, 0.05, 0, 1);
        }

        .auth-btn-transparent:hover {
          background-color: #ff4500;
          border-color: #ff4500;
          color: #fefcf6;
        }

        .auth-right-panel .auth-content {
          transform: translateX(800px);
        }

        .auth-container::before {
          content: "";
          position: absolute;
          height: 220vmax;
          width: 220vmax;
          top: -10%;
          right: 48%;
          transform: translateY(-50%);
          background-color: #161716;
          transition: 1.4s cubic-bezier(0.625, 0.05, 0, 1);
          border-radius: 50%;
          z-index: 6;
        }

        .auth-container.sign-up-mode::before {
          transform: translate(100%, -50%);
          right: 52%;
        }

        .auth-container.sign-up-mode .auth-left-panel .auth-content {
          transform: translateX(-800px);
        }

        .auth-container.sign-up-mode .auth-signin-signup {
          left: 25%;
        }

        .auth-container.sign-up-mode .auth-form.sign-up-form {
          opacity: 1;
          z-index: 2;
          pointer-events: all;
        }

        .auth-container.sign-up-mode .auth-form.sign-in-form {
          opacity: 0;
          z-index: 1;
          pointer-events: none;
        }

        .auth-container.sign-up-mode .auth-right-panel .auth-content {
          transform: translateX(0%);
        }

        .auth-container.sign-up-mode .auth-left-panel {
          pointer-events: none;
        }

        .auth-container.sign-up-mode .auth-right-panel {
          pointer-events: all;
        }

        @media (max-width: 870px) {
          .auth-container {
            min-height: 820px;
            height: auto;
          }

          .auth-signin-signup {
            width: 100%;
            top: 97%;
            transform: translate(-50%, -100%);
            transition: 1s 0.6s cubic-bezier(0.625, 0.05, 0, 1);
          }

          .auth-signin-signup,
          .auth-container.sign-up-mode .auth-signin-signup {
            left: 50%;
          }

          .auth-panels-container {
            grid-template-columns: 1fr;
            grid-template-rows: 1fr 2.4fr 1fr;
          }

          .auth-panel {
            flex-direction: row;
            justify-content: space-between;
            align-items: center;
            padding: 1.5rem 6%;
            grid-column: 1 / 2;
          }

          .auth-right-panel {
            grid-row: 3 / 4;
          }

          .auth-left-panel {
            grid-row: 1 / 2;
          }

          .auth-panel h3 {
            font-size: 24px;
            margin-bottom: 4px;
          }

          .auth-panel p {
            font-size: 13.5px;
            margin-bottom: 10px;
          }

          .auth-container::before {
            width: 1500px;
            height: 1500px;
            transform: translateX(-50%);
            left: 30%;
            bottom: 70%;
            right: initial;
            top: initial;
          }

          .auth-container.sign-up-mode::before {
            transform: translate(-50%, 100%);
            bottom: 30%;
            right: initial;
          }

          .auth-container.sign-up-mode .auth-left-panel .auth-content {
            transform: translateY(-300px);
          }

          .auth-container.sign-up-mode .auth-right-panel .auth-content {
            transform: translateY(0px);
          }

          .auth-right-panel .auth-content {
            transform: translateY(300px);
          }

          .auth-container.sign-up-mode .auth-signin-signup {
            top: 3%;
            transform: translate(-50%, 0);
          }
        }

        @media (max-width: 570px) {
          .auth-form {
            padding: 1.25rem 1.25rem;
          }

          .auth-grid-2 {
            grid-template-columns: 1fr;
            gap: 0;
          }
        }
      `}</style>

      <div className="auth-topbar">
        <Link to="/" className="auth-brand" aria-label="IPDC Home">
          <img
            src="/logo.png"
            alt="IPDC Logo"
            className={isSignUp ? "auth-brand-logo" : "auth-brand-logo is-light"}
          />
        </Link>
        <Link to="/" className="auth-back-link">
          <ArrowLeft size={15} />
          <span>Back to Home</span>
        </Link>
      </div>

      <div className={isSignUp ? "auth-container sign-up-mode" : "auth-container"}>
        <div className="auth-forms-container">
          <div className="auth-signin-signup">
            {/* Sign In Form */}
            <form className="auth-form sign-in-form" onSubmit={handleSignInSubmit}>
              <span className="auth-kicker">
                <span className="auth-kicker-dot" />
                PARTICIPANT &amp; ADMIN ACCESS
              </span>
              <h2 className="auth-title">Sign in</h2>

              {signInNotice ? (
                <div className="auth-alert auth-alert-notice">{signInNotice}</div>
              ) : null}
              {signInError ? (
                <div className="auth-alert auth-alert-error">{signInError}</div>
              ) : null}

              <div className="auth-field">
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <Mail size={16} />
                  </span>
                  <input
                    type="email"
                    required
                    pattern={EMAIL_PATTERN}
                    title={EMAIL_TITLE}
                    autoComplete="email"
                    placeholder="Email address"
                    value={signInEmail}
                    onChange={(e) => {
                      setSignInEmail(e.target.value);
                      setSignInError("");
                    }}
                    className="auth-input"
                  />
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <Lock size={16} />
                  </span>
                  <input
                    type={showSignInPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="Password"
                    value={signInPassword}
                    onChange={(e) => {
                      setSignInPassword(e.target.value);
                      setSignInError("");
                    }}
                    className="auth-input"
                  />
                  <button
                    type="button"
                    aria-label={showSignInPassword ? "Hide password" : "Show password"}
                    className="auth-eye-btn"
                    onClick={() => setShowSignInPassword((v) => !v)}
                  >
                    {showSignInPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="auth-row-meta">
                <label className="auth-checkbox-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="auth-checkbox"
                  />
                  <span>Keep me signed in</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={signInLoading}
                className="auth-btn"
              >
                <span>{signInLoading ? "Signing in..." : "Sign In"}</span>
                <ArrowRight size={16} />
              </button>
            </form>

            {/* Sign Up Form */}
            <form className="auth-form sign-up-form" onSubmit={handleSignUpSubmit}>
              <span className="auth-kicker">
                <span className="auth-kicker-dot" />
                INVICTORIA REGISTRATION
              </span>
              <h2 className="auth-title">Create account</h2>

              {signUpError ? (
                <div className="auth-alert auth-alert-error">{signUpError}</div>
              ) : null}

              <div className="auth-field">
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <User size={16} />
                  </span>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Full name"
                    value={signUpForm.fullName}
                    onChange={updateSignUpField("fullName")}
                    className="auth-input"
                  />
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <Mail size={16} />
                  </span>
                  <input
                    type="email"
                    required
                    pattern={EMAIL_PATTERN}
                    title={EMAIL_TITLE}
                    autoComplete="email"
                    placeholder="Email address"
                    value={signUpForm.email}
                    onChange={updateSignUpField("email")}
                    className="auth-input"
                  />
                </div>
              </div>

              <div className="auth-grid-2">
                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon">
                      <ShieldCheck size={16} />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="USN"
                      value={signUpForm.usn}
                      onChange={updateSignUpField("usn")}
                      className="auth-input"
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon">
                      <GraduationCap size={16} />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Department"
                      value={signUpForm.department}
                      onChange={updateSignUpField("department")}
                      className="auth-input"
                    />
                  </div>
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <Phone size={16} />
                  </span>
                  <input
                    type="tel"
                    required
                    minLength={10}
                    maxLength={10}
                    pattern={PHONE_PATTERN}
                    inputMode="numeric"
                    title={PHONE_TITLE}
                    autoComplete="tel"
                    placeholder="10-digit mobile number"
                    value={signUpForm.contactNumber}
                    onChange={updateSignUpField("contactNumber")}
                    className="auth-input"
                  />
                </div>
              </div>

              <div className="auth-grid-2">
                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon">
                      <Lock size={16} />
                    </span>
                    <input
                      type={showSignUpPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Password"
                      value={signUpForm.password}
                      onChange={updateSignUpField("password")}
                      className="auth-input"
                    />
                    <button
                      type="button"
                      aria-label={showSignUpPassword ? "Hide password" : "Show password"}
                      className="auth-eye-btn"
                      onClick={() => setShowSignUpPassword((v) => !v)}
                    >
                      {showSignUpPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon">
                      <Lock size={16} />
                    </span>
                    <input
                      type={showSignUpPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Confirm"
                      value={signUpForm.confirmPassword}
                      onChange={updateSignUpField("confirmPassword")}
                      className="auth-input"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={signUpLoading}
                className="auth-btn"
              >
                <span>{signUpLoading ? "Creating account..." : "Sign Up"}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>

        {/* Sliding Dark Panels */}
        <div className="auth-panels-container">
          <div className="auth-panel auth-left-panel">
            <div className="auth-content">
              <span className="auth-panel-tag">NEW PARTICIPANT</span>
              <h3>New here?</h3>
              <p>
                Register your profile in seconds to form a team, upload payment
                proof, and track live competition rounds.
              </p>
              <button
                type="button"
                className="auth-btn-transparent"
                onClick={() => {
                  setSignInError("");
                  setIsSignUp(true);
                }}
              >
                <span>Sign up</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <div className="auth-panel auth-right-panel">
            <div className="auth-content">
              <span className="auth-panel-tag">RETURNING MEMBER</span>
              <h3>One of us?</h3>
              <p>
                Welcome back. Sign in to access your team dashboard, round
                status, and announcements.
              </p>
              <button
                type="button"
                className="auth-btn-transparent"
                onClick={() => {
                  setSignUpError("");
                  setIsSignUp(false);
                }}
              >
                <ArrowLeft size={15} />
                <span>Sign in</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
