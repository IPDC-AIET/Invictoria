"use client";

import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { usePageTransition } from "@/components/PageTransitionOverlay";
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import {
  EMAIL_PATTERN,
  EMAIL_TITLE,
  PHONE_PATTERN,
  PHONE_TITLE,
  isValidEmail,
  isValidPhone,
  sanitizePhoneInput,
} from "@/utils/validation";
import {
  getAuthSession,
  getDashboardPathForRole,
  registerAccount,
} from "@/utils/auth";
import styles from "./SignUpPage.module.css";

type FormState = {
  fullName: string;
  email: string;
  usn: string;
  department: string;
  contactNumber: string;
  password: string;
  confirmPassword: string;
};

const EMPTY_FORM: FormState = {
  fullName: "",
  email: "",
  usn: "",
  department: "",
  contactNumber: "",
  password: "",
  confirmPassword: "",
};

type FieldProps = {
  id: keyof FormState;
  label: string;
  placeholder: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  icon: React.ReactNode;
  type?: string;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  title?: string;
};

function Field({
  id,
  label,
  placeholder,
  value,
  onChange,
  icon,
  type = "text",
  autoComplete,
  minLength,
  maxLength,
  pattern,
  inputMode,
  title,
}: FieldProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.inputWrap}>
        <span className={styles.inputIcon}>{icon}</span>
        <input
          id={id}
          name={id}
          type={type}
          required
          minLength={minLength}
          maxLength={maxLength}
          pattern={pattern}
          inputMode={inputMode}
          title={title}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={styles.input}
        />
      </div>
    </div>
  );
}

export default function SignUpPage() {
  const existingSession = getAuthSession();
  const { transitionTo } = usePageTransition();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  if (existingSession?.user) {
    return <Navigate to={getDashboardPathForRole(existingSession.user.role)} replace />;
  }

  const updateField = (key: keyof FormState) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const nextValue =
      key === "contactNumber"
        ? sanitizePhoneInput(event.target.value)
        : event.target.value;
    setForm((previous) => ({ ...previous, [key]: nextValue }));
    setError("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isValidEmail(form.email)) {
      setError("Please enter a valid email address (e.g. abcd@gmail.com).");
      return;
    }

    if (!isValidPhone(form.contactNumber)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      await registerAccount({
        fullName: form.fullName,
        email: form.email,
        usn: form.usn,
        department: form.department,
        contactNumber: form.contactNumber,
        password: form.password,
      });
      transitionTo("/signin", { state: { registeredEmail: form.email.trim() } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <div aria-hidden="true" className={styles.backdrop}>
        <svg
          className={styles.contours}
          viewBox="0 0 1600 1000"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <ellipse cx="180" cy="120" rx="560" ry="560" stroke="#161716" strokeWidth="0.8" />
          <ellipse cx="180" cy="120" rx="760" ry="760" stroke="#161716" strokeWidth="0.6" />
          <path d="M-200 660 C 300 510, 800 610, 1800 360" stroke="#161716" strokeWidth="0.75" />
          <path d="M-200 860 C 400 710, 1000 790, 1800 530" stroke="#161716" strokeWidth="0.6" />
        </svg>
      </div>

      <header className={styles.header}>
        <Link to="/" className={styles.logoLink}>
          <span className={styles.logoFrame}>
            <img
              src="/logo.png"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
              alt="IPDC Logo"
              className={styles.logo}
            />
          </span>
        </Link>

        <Link to="/signin" className={styles.signInPill}>
          <ArrowLeft className={styles.signInIcon} />
          Sign in
        </Link>
      </header>

      <div className={styles.layout}>
        <section>
          <span className={styles.pill}>IPDC · Sign Up</span>
          <h1 className={styles.headline}>Join the debate.</h1>
          <p className={styles.lead}>
            Create your Invictoria account to register your team, submit proof of payment and follow the leaderboard.
          </p>

          <div className={styles.pills}>
            <span className={styles.pill}>2-member teams</span>
            <span className={styles.pill}>Manual QR payment</span>
            <span className={styles.pill}>IPDC 2026</span>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHead}>
            <span className={styles.step}>Step 01 / 01</span>
            <h2 className={styles.cardTitle}>Sign up</h2>
            <p className={styles.cardSubtitle}>
              Create your account using the details you will use for your team.
            </p>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            <Field
              id="fullName"
              label="Full name"
              placeholder="Your full name"
              value={form.fullName}
              onChange={updateField("fullName")}
              icon={<User />}
              autoComplete="name"
            />

            <Field
              id="email"
              label="Email address"
              type="email"
              placeholder="your.email@example.com"
              value={form.email}
              onChange={updateField("email")}
              icon={<Mail />}
              autoComplete="email"
              pattern={EMAIL_PATTERN}
              title={EMAIL_TITLE}
            />

            <div className={styles.row}>
              <Field
                id="usn"
                label="USN"
                placeholder="AIET0001"
                value={form.usn}
                onChange={updateField("usn")}
                icon={<ShieldCheck />}
              />

              <Field
                id="contactNumber"
                label="Contact number"
                type="tel"
                placeholder="9876543210"
                value={form.contactNumber}
                onChange={updateField("contactNumber")}
                icon={<Phone />}
                autoComplete="tel"
                minLength={10}
                maxLength={10}
                pattern={PHONE_PATTERN}
                inputMode="numeric"
                title={PHONE_TITLE}
              />
            </div>

            <Field
              id="department"
              label="Department"
              placeholder="Computer Science & Engineering"
              value={form.department}
              onChange={updateField("department")}
              icon={<GraduationCap />}
            />

            <div className={styles.row}>
              <Field
                id="password"
                label="Password"
                type="password"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={updateField("password")}
                icon={<Lock />}
                autoComplete="new-password"
                minLength={8}
              />

              <Field
                id="confirmPassword"
                label="Confirm password"
                type="password"
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={updateField("confirmPassword")}
                icon={<Lock />}
                autoComplete="new-password"
                minLength={8}
              />
            </div>

            {error && (
              <p role="alert" aria-live="polite" className={styles.error}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className={styles.submit}
            >
              {isLoading ? "Signing up..." : "Sign up"}
              <ArrowRight className={styles.submitIcon} />
            </button>
          </form>

          <p className={styles.footerNote}>
            Already have an account?{" "}
            <Link to="/signin" className={styles.footerLink}>
              Sign in
            </Link>
          </p>
        </section>
      </div>

      <footer className={styles.footer}>
        Invictoria · IPDC Technical Debate Competition
      </footer>
    </main>
  );
}
