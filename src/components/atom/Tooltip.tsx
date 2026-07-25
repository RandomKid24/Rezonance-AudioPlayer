import { useState, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { KeyBadge } from "./KeyBadge";

interface TooltipProps {
  content: ReactNode;
  shortcut?: string | null;
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  delayMs?: number;
  className?: string;
}

export function Tooltip({
  content,
  shortcut,
  children,
  side = "top",
  delayMs = 100,
  className,
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = () => {
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setVisible(true), delayMs);
  };

  const hide = () => {
    clearTimeout(timeoutRef.current);
    setVisible(false);
  };

  const positionStyles: Record<string, string> = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2",
  };

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {visible && (
        <div
          className={cn(
            "pointer-events-none absolute z-[100] flex items-center gap-2 whitespace-nowrap rounded-lg border border-white/15 bg-[#161622]/95 px-2.5 py-1.5 text-xs font-medium text-zinc-200 shadow-xl backdrop-blur-md transition-all duration-150 ease-out animate-in fade-in-0 zoom-in-95",
            positionStyles[side],
            className,
          )}
        >
          <span>{content}</span>
          {shortcut && <KeyBadge shortcut={shortcut} size="sm" />}
        </div>
      )}
    </div>
  );
}

export default Tooltip;
