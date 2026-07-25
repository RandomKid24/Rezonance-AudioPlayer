import { useMemo } from "react";
import {
  Command,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  CornerDownLeft,
  Option,
  ArrowUpToLine,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface KeyBadgeProps {
  shortcut?: string | null;
  className?: string;
  size?: "sm" | "md";
}

interface KeySpec {
  raw: string;
  label: string;
  icon?: React.ReactNode;
}

function parseShortcut(shortcut?: string | null): KeySpec[] {
  if (!shortcut) return [];

  const isMac = typeof navigator !== "undefined" && navigator.userAgent.includes("Mac");
  const parts = shortcut.split("+").map((p) => p.trim());

  return parts.map((part) => {
    const lower = part.toLowerCase();

    if (lower === "cmdorctrl" || lower === "cmd" || lower === "ctrl" || lower === "control") {
      if (isMac) {
        return {
          raw: part,
          label: "Cmd",
          icon: <Command className="h-3 w-3" />,
        };
      }
      return {
        raw: part,
        label: "Ctrl",
        icon: <span className="font-mono text-[10px] font-bold leading-none">⌃</span>,
      };
    }

    if (lower === "shift") {
      return {
        raw: part,
        label: "Shift",
        icon: <ArrowUpToLine className="h-3 w-3" />,
      };
    }

    if (lower === "alt" || lower === "option") {
      return {
        raw: part,
        label: isMac ? "Option" : "Alt",
        icon: <Option className="h-3 w-3" />,
      };
    }

    if (lower === "right" || lower === "arrowright") {
      return {
        raw: part,
        label: "Right",
        icon: <ArrowRight className="h-3 w-3" />,
      };
    }

    if (lower === "left" || lower === "arrowleft") {
      return {
        raw: part,
        label: "Left",
        icon: <ArrowLeft className="h-3 w-3" />,
      };
    }

    if (lower === "up" || lower === "arrowup") {
      return {
        raw: part,
        label: "Up",
        icon: <ArrowUp className="h-3 w-3" />,
      };
    }

    if (lower === "down" || lower === "arrowdown") {
      return {
        raw: part,
        label: "Down",
        icon: <ArrowDown className="h-3 w-3" />,
      };
    }

    if (lower === "space") {
      return {
        raw: part,
        label: "Space",
        icon: <span className="font-mono text-[10px] font-bold leading-none">␣</span>,
      };
    }

    if (lower === "enter" || lower === "return") {
      return {
        raw: part,
        label: "Enter",
        icon: <CornerDownLeft className="h-3 w-3" />,
      };
    }

    if (lower === "," || lower === "comma") {
      return {
        raw: part,
        label: ",",
      };
    }

    return {
      raw: part,
      label: part.toUpperCase(),
    };
  });
}

export function KeyBadge({ shortcut, className, size = "sm" }: KeyBadgeProps) {
  const keys = useMemo(() => parseShortcut(shortcut), [shortcut]);

  if (!keys.length) return null;

  return (
    <div className={cn("inline-flex items-center gap-1.5 select-none", className)}>
      {keys.map((keyItem, index) => (
        <kbd
          key={`${keyItem.raw}-${index}`}
          className={cn(
            "inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/[0.08] font-mono text-zinc-300 shadow-sm backdrop-blur-md transition-colors",
            size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs",
          )}
        >
          {keyItem.icon && <span className="text-indigo-400">{keyItem.icon}</span>}
          <span className="font-medium tracking-tight">{keyItem.label}</span>
        </kbd>
      ))}
    </div>
  );
}

export default KeyBadge;
