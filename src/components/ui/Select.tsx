import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  label: string;
  value: string;
}

export interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function Select({
  value,
  onChange,
  options,
  placeholder = "Select...",
  className,
  disabled = false,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn("relative inline-block text-left select-none", className)}
    >
      {/* Custom Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex h-9 items-center justify-between gap-3 rounded-xl border border-indigo-500/20 bg-[#14141d] px-3.5 text-xs font-semibold text-white shadow-md transition-all duration-150 cursor-pointer outline-none hover:border-indigo-500/40 hover:bg-[#181824] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed",
          isOpen &&
            "border-indigo-500/60 bg-[#181824] shadow-[0_0_15px_rgba(99,102,241,0.25)] ring-2 ring-indigo-500/20",
        )}
      >
        <span className="truncate">{selectedOption?.label ?? placeholder}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 flex-shrink-0",
            isOpen && "rotate-180 text-indigo-400",
          )}
        />
      </button>

      {/* Floating Options Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 z-50 min-w-[180px] max-h-64 overflow-y-auto rounded-2xl border border-indigo-500/25 bg-[#161622]/95 backdrop-blur-2xl p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.85)] animate-in fade-in-0 zoom-in-95 duration-150 scrollbar-thin">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs transition-all duration-150 text-left cursor-pointer my-0.5",
                  isSelected
                    ? "bg-gradient-to-r from-indigo-600/25 to-indigo-500/15 text-indigo-300 border border-indigo-500/40 font-bold shadow-inner"
                    : "text-zinc-300 hover:bg-indigo-600/15 hover:text-indigo-200 border border-transparent font-medium",
                )}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 text-indigo-400 flex-shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Select;
