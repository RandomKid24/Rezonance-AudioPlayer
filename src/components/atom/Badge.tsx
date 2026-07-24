import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "secondary" | "outline" | "primary";
  className?: string;
}

const badgeStyles: Record<string, string> = {
  default: "bg-surface-3 text-text-muted",
  secondary: "bg-primary/10 text-primary",
  outline: "border border-border text-text-muted",
  primary: "bg-primary text-white",
};

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        badgeStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
