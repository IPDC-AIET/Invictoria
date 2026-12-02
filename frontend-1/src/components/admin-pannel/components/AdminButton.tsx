import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { Loader2 } from "lucide-react";

export type AdminButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "approve"
  | "destructive"
  | "destructive-solid"
  | "ghost";

export type AdminButtonSize = "sm" | "md" | "lg" | "icon";

function adminButtonClass(
  variant: AdminButtonVariant = "secondary",
  size: AdminButtonSize = "lg",
  extra = "",
): string {
  return `inv-btn inv-btn--${variant} inv-btn--${size}${extra ? ` ${extra}` : ""}`;
}

export interface AdminButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  loading?: boolean;
  accentDot?: boolean;
  children: ReactNode;
}

export function AdminButton({
  variant = "secondary",
  size = "lg",
  loading = false,
  accentDot = false,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}: AdminButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={adminButtonClass(variant, size, className)}
      {...rest}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" /> : null}
      {children}
      {accentDot && variant === "primary" && !loading ? (
        <span className="inv-btn__dot" aria-hidden="true" />
      ) : null}
    </button>
  );
}

export interface AdminLinkButtonProps extends LinkProps {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  className?: string;
  children: ReactNode;
}

export function AdminLinkButton({
  variant = "secondary",
  size = "lg",
  className = "",
  children,
  ...rest
}: AdminLinkButtonProps) {
  return (
    <Link className={adminButtonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}

export type AdminAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
};
