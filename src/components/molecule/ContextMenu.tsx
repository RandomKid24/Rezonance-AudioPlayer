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
      className="fixed z-[100] min-w-[220px] rounded-md border border-border-default bg-surface-elevated/95 backdrop-blur-xl py-2 shadow-2xl"
      style={{ left: adjustedX, top: adjustedY }}
    >
      {items.map((item, i) =>
        item.divider ? (
          <div key={i} className="my-1.5 mx-2 h-px bg-border-default" />
        ) : (
          <button
            key={i}
            disabled={item.disabled}
            onClick={() => {
              item.action?.();
              closeContextMenu();
            }}
            className={cn(
              "group flex w-full items-center gap-3 px-3.5 text-left text-xs font-medium transition-colors h-9 cursor-pointer",
              item.disabled
                ? "cursor-not-allowed opacity-50 text-text-tertiary"
                : "text-text-secondary hover:bg-surface-hover hover:text-text-primary",
            )}
          >
            {item.label === "Play" && (
              <Play className="h-4 w-4 opacity-70 group-hover:opacity-100 text-accent" />
            )}
            {item.label === "Play Next" && (
              <Plus className="h-4 w-4 opacity-70 group-hover:opacity-100 text-accent" />
            )}
            {item.label === "Add to Favorites" && (
              <Heart className="h-4 w-4 opacity-70 group-hover:opacity-100 text-accent" />
            )}
            {item.label === "Remove from Favorites" && (
              <Heart
                className="h-4 w-4 opacity-70 group-hover:opacity-100 text-accent"
                fill="currentColor"
              />
            )}
            {item.label === "Add to Playlist" && (
              <ListMusic className="h-4 w-4 opacity-70 group-hover:opacity-100 text-accent" />
            )}
            {item.label === "Track Info" && (
              <Info className="h-4 w-4 opacity-70 group-hover:opacity-100 text-accent" />
            )}
            <span className="flex-1">{item.label}</span>
            {!item.divider && (
              <ChevronRight className="h-3.5 w-3.5 text-text-tertiary opacity-0 transition-opacity group-hover:opacity-60" />
            )}
          </button>
        ),
      )}
    </div>
  );
}

export default ContextMenu;
