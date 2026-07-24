import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "ghost" | "destructive" | "outline";
  size?: "default" | "sm" | "lg" | "icon";
}

const variantStyles: Record<string, string> = {
  default: "bg-primary text-white hover:bg-primary-hover",
  secondary: "bg-surface-2 text-text hover:bg-surface-3",
  ghost: "text-text-muted hover:bg-surface-2 hover:text-text",
  destructive: "bg-error/10 text-error hover:bg-error/20",
  outline: "border border-border text-text-muted hover:bg-surface-2 hover:text-text",
};

const sizeStyles: Record<string, string> = {
  default: "h-12 px-5 text-[15px]",
  sm: "h-11 px-4 text-[13px]",
  lg: "h-14 px-6 text-[15px]",
  icon: "h-12 w-12",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        "disabled:pointer-events-none disabled:opacity-50",
        variantStyles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    />
  ),
);
Button.displayName = "Button";
