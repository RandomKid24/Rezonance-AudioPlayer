import { cn } from "@/lib/utils";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function Toggle({
  checked,
  onChange,
  disabled = false,
  className,
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 flex-shrink-0 rounded-full transition-all duration-200 cursor-pointer outline-none border disabled:opacity-50 disabled:cursor-not-allowed",
        checked
          ? "bg-indigo-600 border-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.35)]"
          : "bg-[#22222d] border-white/10 hover:bg-[#2c2c3a]",
        className,
      )}
    >
      <span
        className={cn(
          "absolute top-[2px] h-[18px] w-[18px] rounded-full shadow-md transition-transform duration-200 pointer-events-none",
          checked
            ? "left-[22px] bg-indigo-100 shadow-indigo-900/50"
            : "left-[2px] bg-zinc-300",
        )}
      />
    </button>
  );
}

export default Toggle;
