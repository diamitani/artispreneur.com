import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Design System v3 ("Ledgerly") buttons.
 * One primary (emerald→teal gradient) action per screen, worded as the outcome
 * ("Build my EPK", not "Submit"). The teal accent variant is for premium moments.
 * The gradient fill is bright, so it carries dark ink (6:1+), never white text.
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "gold" | "dark";
export type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand-gradient text-on-brand shadow-ap-brand hover:brightness-105",
  secondary: "border border-line bg-card text-ink shadow-sm hover:border-brand hover:bg-muted",
  ghost: "text-ink-soft hover:bg-muted hover:text-ink",
  gold: "bg-gold text-ink shadow-ap hover:brightness-95",
  dark: "bg-ink text-white hover:bg-black",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-9 rounded-xl px-3.5 text-sm",
  md: "h-11 rounded-xl px-5 text-sm",
  lg: "h-12 rounded-2xl px-6 text-base",
};

export function buttonStyles(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
};

export function ButtonLink({ variant = "primary", size = "md", className, children, ...props }: ButtonLinkProps) {
  return (
    <Link {...props} className={buttonStyles(variant, size, className)}>
      {children}
    </Link>
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} {...props} className={buttonStyles(variant, size, className)} />;
}
