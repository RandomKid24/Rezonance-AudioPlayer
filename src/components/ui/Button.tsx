import { forwardRef } from "react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref,
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-bold rounded-xl transition-all duration-150 active:scale-[0.98] outline-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none";

    const variants = {
      primary:
        "bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white shadow-md shadow-indigo-600/25 border border-indigo-500/50",
      secondary:
        "bg-[#1c1c28] border border-indigo-500/20 hover:bg-white/10 hover:border-indigo-500/40 text-zinc-300 hover:text-white shadow-sm",
      ghost:
        "text-zinc-400 hover:text-white hover:bg-white/10",
      outline:
        "border border-indigo-500/30 text-zinc-300 hover:text-white hover:bg-indigo-600/20 hover:border-indigo-500/50 bg-transparent",
      danger:
        "bg-red-600 hover:bg-red-500 text-white shadow-md shadow-red-600/20 border border-red-500/40",
    };

    const sizes = {
      sm: "px-3.5 py-1.5 text-xs gap-1.5",
      md: "px-4.5 py-2 text-xs gap-2",
      lg: "px-6 py-2.5 text-sm gap-2.5",
      icon: "p-2 text-xs",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : null}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

export default Button;
