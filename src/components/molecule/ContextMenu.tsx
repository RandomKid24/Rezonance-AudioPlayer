import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/ui-store";
import { Play, Plus, Heart, ListMusic, Info, ChevronRight } from "lucide-react";

export function ContextMenu() {
  const contextMenu = useUIStore((s) => s.contextMenu);
  const closeContextMenu = useUIStore((s) => s.closeContextMenu);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contextMenu) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeContextMenu();
      }
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeContextMenu();
    };
    window.addEventListener("mousedown", handler);
    window.addEventListener("keydown", keyHandler);
    return () => {
      window.removeEventListener("mousedown", handler);
      window.removeEventListener("keydown", keyHandler);
    };
  }, [contextMenu, closeContextMenu]);

  if (!contextMenu) return null;

  const { x, y, items } = contextMenu;

  const menuWidth = 240;
  const menuHeight = items.length * 36 + 16;
  const adjustedX = Math.min(x, window.innerWidth - menuWidth - 8);
  const adjustedY = Math.min(y, window.innerHeight - menuHeight - 8);

  return (
    <div
      ref={menuRef}
      className="fixed z-[100] min-w-[220px] rounded-2xl border border-indigo-500/25 bg-[#161622]/95 backdrop-blur-2xl p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.85)] animate-in fade-in-0 zoom-in-95 duration-150 select-none"
      style={{ left: adjustedX, top: adjustedY }}
    >
      {items.map((item, i) =>
        item.divider ? (
          <div key={i} className="my-1.5 mx-2 h-px bg-indigo-500/15" />
        ) : (
          <button
            key={i}
            disabled={item.disabled}
            onClick={() => {
              item.action?.();
              closeContextMenu();
            }}
            className={cn(
              "group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all duration-150 cursor-pointer my-0.5 border border-transparent",
              item.disabled
                ? "cursor-not-allowed opacity-50 text-zinc-500"
                : "text-zinc-300 hover:bg-indigo-600/15 hover:text-indigo-200 hover:border-indigo-500/20 active:scale-[0.98]",
            )}
          >
            {item.label === "Play" && (
              <Play className="h-3.5 w-3.5 opacity-80 group-hover:opacity-100 text-indigo-400" />
            )}
            {item.label === "Play Next" && (
              <Plus className="h-3.5 w-3.5 opacity-80 group-hover:opacity-100 text-indigo-400" />
            )}
            {item.label === "Add to Favorites" && (
              <Heart className="h-3.5 w-3.5 opacity-80 group-hover:opacity-100 text-indigo-400" />
            )}
            {item.label === "Remove from Favorites" && (
              <Heart
                className="h-3.5 w-3.5 opacity-80 group-hover:opacity-100 text-indigo-400"
                fill="currentColor"
              />
            )}
            {item.label === "Add to Playlist" && (
              <ListMusic className="h-3.5 w-3.5 opacity-80 group-hover:opacity-100 text-indigo-400" />
            )}
            {item.label === "Track Info" && (
              <Info className="h-3.5 w-3.5 opacity-80 group-hover:opacity-100 text-indigo-400" />
            )}
            <span className="flex-1 truncate">{item.label}</span>
            {!item.divider && (
              <ChevronRight className="h-3.5 w-3.5 text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100 text-indigo-400" />
            )}
          </button>
        ),
      )}
    </div>
  );
}

export default ContextMenu;
