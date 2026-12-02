"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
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
import { api } from "@/lib/api";
import {
  getDashboardPathForRole,
  saveAuthSession,
  type AuthUser,
} from "@/lib/auth";
import styles from "./register.module.css";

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

type LoginResponse = {
  access: string;
  refresh: string;
  user: AuthUser;
};

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Unable to create your account. Please try again.";
}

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

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const updateField = (key: keyof FormState) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }));
    setError("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) return;

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    setError("");

    const email = form.email.trim();

    try {
      await api.post<AuthUser>("/api/v1/auth/register", {
        email,
        password: form.password,
        full_name: form.fullName.trim(),
        usn: form.usn.trim(),
        department: form.department.trim(),
        contact_number: form.contactNumber.trim(),
      });
    } catch (error) {
      setError(errorMessage(error));
      setIsLoading(false);
      return;
    }

    // Registration succeeded. Sign the new account in so the user can move
    // straight into their role dashboard without re-entering credentials.
    try {
      const session = await api.post<LoginResponse>("/api/v1/auth/login", {
        email,
        password: form.password,
      });

      saveAuthSession({
        mode: "api",
        user: session.user,
        access: session.access,
        refresh: session.refresh,
      });
      router.replace(getDashboardPathForRole(session.user.role));
    } catch {
      // The account exists even if the automatic sign-in failed, so fall back
      // to the sign-in screen instead of showing the form again.
      router.replace("/signin");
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
        <Link href="/" className={styles.logoLink}>
          <span className={styles.logoFrame}>
            <Image
              src="/logo.png"
              alt="IPDC Logo"
              fill
              className={styles.logo}
              priority
            />
          </span>
        </Link>

        <Link href="/signin" className={styles.signInPill}>
          <ArrowLeft className={styles.signInIcon} />
          Sign in
        </Link>
      </header>

      <div className={styles.layout}>
        <section>
          <span className={styles.pill}>IPDC · Registration</span>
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
            <h2 className={styles.cardTitle}>Create your account</h2>
            <p className={styles.cardSubtitle}>
              Use the details you will use for your team.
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
              {isLoading ? "Creating account..." : "Create account"}
              <ArrowRight className={styles.submitIcon} />
            </button>
          </form>

          <p className={styles.footerNote}>
            Already registered?{" "}
            <Link href="/signin" className={styles.footerLink}>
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
