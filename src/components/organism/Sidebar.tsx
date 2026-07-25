import { Link, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  Home,
  Library,
  ListMusic,
  Settings,
  Music,
  Users,
  Disc3,
  Tag,
  Heart,
  Clock,
  TrendingUp,
  Plus,
  PanelLeftClose,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/ui-store";
import { usePlaylistStore } from "@/stores/playlist-store";
import { useLibraryStore } from "@/stores/library-store";
import { useSettingsStore } from "@/stores/settings-store";
import { Tooltip } from "@/components/atom/Tooltip";
import type { MouseEvent } from "react";

export function Sidebar() {
  const { t } = useTranslation();
  const location = useLocation();
  const sidebarWidth = useUIStore((s) => s.sidebarWidth);
  const setSidebarWidth = useUIStore((s) => s.setSidebarWidth);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const openModal = useUIStore((s) => s.openModal);
  const playlists = usePlaylistStore((s) => s.playlists);
  const trackCount = useLibraryStore((s) => s.trackCount);
  const settings = useSettingsStore((s) => s.settings);

  const isActive = (path: string) => location.pathname === path;
  const isLibraryChild = location.pathname.startsWith("/library");
  const isPlaylistsChild = location.pathname.startsWith("/playlists");

  const handleResizeStart = (e: MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const handleMouseMove = (ev: globalThis.MouseEvent) => {
      const newWidth = Math.max(200, Math.min(360, startWidth + ev.clientX - startX));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const navItems = [
    { to: "/", icon: Home, label: t("nav.home") },
    {
      to: "/library/tracks",
      icon: Library,
      label: t("nav.library"),
      badge: trackCount > 0 ? trackCount : undefined,
    },
    { to: "/playlists", icon: ListMusic, label: t("nav.playlists") },
    {
      to: "/settings",
      icon: Settings,
      label: t("nav.settings"),
      shortcut: settings.shortcuts.app_settings,
    },
  ];

  const libraryItems = [
    { to: "/library/tracks", icon: Music, label: t("nav.allSongs") },
    { to: "/library/artists", icon: Users, label: t("nav.artists") },
    { to: "/library/albums", icon: Disc3, label: t("nav.albums") },
    { to: "/library/genres", icon: Tag, label: t("nav.genres") },
    { to: "/library/favorites", icon: Heart, label: t("nav.favorites") },
    { to: "/library/recently-played", icon: Clock, label: t("nav.recentlyPlayed") },
    { to: "/library/most-played", icon: TrendingUp, label: t("nav.mostPlayed") },
  ];

  return (
    <div className="relative flex h-full flex-col bg-[#111116] text-white select-none">
      {/* App Header */}
      <div
        className="flex h-14 flex-shrink-0 items-center justify-between px-4 border-b border-white/[0.08]"
        data-tauri-drag-region
      >
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-600/20">
            <Music className="h-4.5 w-4.5" />
          </div>
          <span className="text-sm font-bold tracking-tight text-white">{t("app.name")}</span>
        </Link>
        <Tooltip
          content="Toggle Sidebar"
          shortcut={settings.shortcuts.app_toggle_sidebar}
          side="right"
        >
          <button
            onClick={toggleSidebar}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </Tooltip>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Top Level Items */}
        <div className="space-y-1">
          {navItems.map((item) => {
            const active =
              isActive(item.to) ||
              (item.to !== "/" && isLibraryChild && item.to.startsWith("/library")) ||
              (item.to === "/playlists" && isPlaylistsChild);

            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex h-9.5 items-center gap-3 rounded-xl px-3 text-xs font-semibold transition-all duration-150 border",
                  active
                    ? "bg-indigo-600/15 border-indigo-500/30 text-indigo-300 font-bold shadow-sm"
                    : "border-transparent text-zinc-400 hover:bg-white/[0.05] hover:text-white",
                )}
              >
                <item.icon
                  className={cn(
                    "h-4 w-4 flex-shrink-0",
                    active ? "text-indigo-400" : "text-zinc-400",
                  )}
                />
                <span className="flex-1 truncate">{item.label}</span>
                {"badge" in item && item.badge != null && (
                  <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300 tabular-nums border border-indigo-500/30">
                    {item.badge > 999 ? `${(item.badge / 1000).toFixed(1)}k` : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Library Items */}
        {(isLibraryChild || location.pathname === "/") && (
          <div>
            <h3 className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              {t("nav.library")}
            </h3>
            <div className="space-y-1">
              {libraryItems.map((item) => {
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "flex h-9 items-center gap-3 rounded-xl px-3 text-xs font-semibold transition-all duration-150 border",
                      active
                        ? "bg-indigo-600/15 border-indigo-500/30 text-indigo-300 font-bold shadow-sm"
                        : "border-transparent text-zinc-400 hover:bg-white/[0.05] hover:text-white",
                    )}
                  >
                    <item.icon
                      className={cn(
                        "h-4 w-4 flex-shrink-0",
                        active ? "text-indigo-400" : "text-zinc-500",
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Playlists */}
        <div>
          <div className="mb-2 flex items-center justify-between px-3">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              {t("nav.playlists")}
            </h3>
            <button
              onClick={() => openModal("createPlaylist")}
              className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              title="Create Playlist"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-1">
            {playlists.length === 0 ? (
              <p className="px-3 py-1.5 text-xs text-zinc-500 italic">{t("playlist.empty")}</p>
            ) : (
              playlists.map((playlist) => {
                const active = isActive(`/playlists/${playlist.id}`);
                return (
                  <Link
                    key={playlist.id}
                    to="/playlists/$id"
                    params={{ id: String(playlist.id) }}
                    className={cn(
                      "flex h-9 items-center gap-3 rounded-xl px-3 text-xs font-semibold transition-all duration-150 border",
                      active
                        ? "bg-indigo-600/15 border-indigo-500/30 text-indigo-300 font-bold shadow-sm"
                        : "border-transparent text-zinc-400 hover:bg-white/[0.05] hover:text-white",
                    )}
                  >
                    <ListMusic
                      className={cn(
                        "h-4 w-4 flex-shrink-0",
                        active ? "text-indigo-400" : "text-zinc-500",
                      )}
                    />
                    <span className="truncate">{playlist.name}</span>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </nav>

      {/* Footer: What's New / Changelog Button */}
      <div className="p-3 border-t border-white/[0.08]">
        <button
          onClick={() => openModal("changelog")}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-400 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer border border-transparent hover:border-white/10"
        >
          <Sparkles className="h-4 w-4 text-indigo-400" />
          <span>What's New</span>
          <span className="ml-auto rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-bold text-indigo-400">
            v0.3.0
          </span>
        </button>
      </div>

      {/* Resize handle */}
      <div
        className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-indigo-500/40 transition-colors"
        onMouseDown={handleResizeStart}
      />
    </div>
  );
}

export default Sidebar;
