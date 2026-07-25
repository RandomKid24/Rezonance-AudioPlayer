import type { ReactNode } from "react";
import { Sidebar } from "@/components/organism/Sidebar";
import { NowPlayingBar } from "@/components/organism/NowPlayingBar";
import { ContextMenu } from "@/components/molecule/ContextMenu";
import { ScanFolderModal } from "@/components/molecule/ScanFolderModal";
import { TrackInfoModal } from "@/components/molecule/TrackInfoModal";
import { CreatePlaylistModal } from "@/components/molecule/CreatePlaylistModal";
import { ConfirmDeleteModal } from "@/components/molecule/ConfirmDeleteModal";
import { ChangelogModal } from "@/components/molecule/ChangelogModal";
import { useUIStore } from "@/stores/ui-store";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { useSettingsStore } from "@/stores/settings-store";
import { usePlaylistStore } from "@/stores/playlist-store";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import i18n from "@/lib/i18n";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const navigate = useNavigate();
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const sidebarWidth = useUIStore((s) => s.sidebarWidth);
  const setSidebarWidth = useUIStore((s) => s.setSidebarWidth);
  const setNowPlayingBarStyle = useUIStore((s) => s.setNowPlayingBarStyle);
  const loadPlayerState = usePlayerStore((s) => s.loadState);
  const loadTrackCount = useLibraryStore((s) => s.loadTrackCount);
  const settings = useSettingsStore((s) => s.settings);
  const setPartial = useSettingsStore((s) => s.setPartial);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadPlaylists = usePlaylistStore((s) => s.loadPlaylists);
  const settingsLoaded = useRef(false);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.next);
  const previousTrack = usePlayerStore((s) => s.previous);
  const skipForward = usePlayerStore((s) => s.skipForward);
  const skipBackward = usePlayerStore((s) => s.skipBackward);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const volume = usePlayerStore((s) => s.volume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const toggleRepeat = usePlayerStore((s) => s.toggleRepeat);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const searchOpen = useUIStore((s) => s.searchOpen);
  const setSearchOpen = useUIStore((s) => s.setSearchOpen);

  useEffect(() => {
    const shortcuts = settings.shortcuts;

    function matchesShortcut(event: KeyboardEvent, binding: string | null): boolean {
      if (!binding) return false;
      const parts = binding.toLowerCase().split("+");
      const key = parts[parts.length - 1];
      const needCtrl =
        parts.includes("ctrl") || parts.includes("cmdorctrl") || parts.includes("cmd");
      const needShift = parts.includes("shift");
      const needAlt = parts.includes("alt") || parts.includes("option");

      const isMac = typeof navigator !== "undefined" && navigator.userAgent.includes("Mac");
      const modKey = isMac ? event.metaKey : event.ctrlKey;

      if (needCtrl && !modKey) return false;
      if (!needCtrl && (event.metaKey || event.ctrlKey)) return false;
      if (needShift && !event.shiftKey) return false;
      if (!needShift && event.shiftKey) return false;
      if (needAlt && !event.altKey) return false;
      if (!needAlt && event.altKey) return false;

      const eventKey = event.key.toLowerCase();
      const eventCode = event.code.toLowerCase();

      if (key === "space") {
        return eventKey === " " || eventKey === "space" || eventCode === "space";
      }
      if (key === "right" || key === "arrowright") {
        return eventKey === "arrowright" || eventCode === "arrowright";
      }
      if (key === "left" || key === "arrowleft") {
        return eventKey === "arrowleft" || eventCode === "arrowleft";
      }
      if (key === "up" || key === "arrowup") {
        return eventKey === "arrowup" || eventCode === "arrowup";
      }
      if (key === "down" || key === "arrowdown") {
        return eventKey === "arrowdown" || eventCode === "arrowdown";
      }
      if (key === "," || key === "comma") {
        return eventKey === "," || eventCode === "comma";
      }

      return eventKey === key || eventCode === `key${key}`;
    }

    function handleKeyDown(event: KeyboardEvent) {
      const activeEl = document.activeElement;
      const isInput =
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          (activeEl as HTMLElement).isContentEditable);

      if (isInput) return;

      if (matchesShortcut(event, shortcuts.app_play_pause)) {
        event.preventDefault();
        togglePlay();
      } else if (matchesShortcut(event, shortcuts.app_next)) {
        event.preventDefault();
        nextTrack();
      } else if (matchesShortcut(event, shortcuts.app_previous)) {
        event.preventDefault();
        previousTrack();
      } else if (matchesShortcut(event, shortcuts.app_skip_forward)) {
        event.preventDefault();
        skipForward(10000);
      } else if (matchesShortcut(event, shortcuts.app_skip_backward)) {
        event.preventDefault();
        skipBackward(10000);
      } else if (matchesShortcut(event, shortcuts.app_volume_up)) {
        event.preventDefault();
        setVolume(Math.min(1, volume + 0.05));
      } else if (matchesShortcut(event, shortcuts.app_volume_down)) {
        event.preventDefault();
        setVolume(Math.max(0, volume - 0.05));
      } else if (matchesShortcut(event, shortcuts.app_mute)) {
        event.preventDefault();
        toggleMute();
      } else if (matchesShortcut(event, shortcuts.app_search)) {
        event.preventDefault();
        setSearchOpen(!searchOpen);
      } else if (matchesShortcut(event, shortcuts.app_settings)) {
        event.preventDefault();
        navigate({ to: "/settings" });
      } else if (matchesShortcut(event, shortcuts.app_toggle_sidebar)) {
        event.preventDefault();
        toggleSidebar();
      } else if (matchesShortcut(event, shortcuts.app_shuffle)) {
        event.preventDefault();
        toggleShuffle();
      } else if (matchesShortcut(event, shortcuts.app_repeat)) {
        event.preventDefault();
        toggleRepeat();
      } else if (matchesShortcut(event, shortcuts.app_favorite)) {
        event.preventDefault();
        if (currentTrack?.id) toggleFavorite(currentTrack.id);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    settings.shortcuts,
    togglePlay,
    nextTrack,
    previousTrack,
    skipForward,
    skipBackward,
    setVolume,
    volume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    toggleFavorite,
    currentTrack,
    searchOpen,
    setSearchOpen,
    toggleSidebar,
    navigate,
  ]);

  useEffect(() => {
    loadPlayerState();
    loadTrackCount();
    loadSettings();
    loadPlaylists();
  }, [loadPlayerState, loadTrackCount, loadSettings, loadPlaylists]);

  useEffect(() => {
    if (settingsLoaded.current) return;
    if (settings.general.language !== i18n.language) {
      i18n.changeLanguage(settings.general.language);
    }
    setNowPlayingBarStyle(settings.ui.now_playing_bar_style as "full" | "compact" | "hidden");
    if (settings.ui.sidebar_width !== sidebarWidth) {
      setSidebarWidth(settings.ui.sidebar_width);
    }
    settingsLoaded.current = true;
  }, [
    settings.general.language,
    settings.ui.now_playing_bar_style,
    settings.ui.sidebar_width,
    setNowPlayingBarStyle,
    setSidebarWidth,
    sidebarWidth,
  ]);

  useEffect(() => {
    if (!settingsLoaded.current) return;
    const currentUiSettings = useSettingsStore.getState().settings.ui;
    if (currentUiSettings.show_sidebar !== sidebarOpen) {
      setPartial("ui", { ...currentUiSettings, show_sidebar: sidebarOpen });
    }
  }, [sidebarOpen, setPartial]);

  return (
    <div
      className={cn(
        "relative flex h-screen w-screen flex-col bg-[#0c0c0e] text-white selection:bg-indigo-600 selection:text-white overflow-hidden",
        !settings.ui.animations_enabled && "[&_*]:!transition-none [&_*]:!animation-none",
      )}
    >
      {/* Floating Toggle Button with smooth fade+scale transition */}
      <button
        onClick={toggleSidebar}
        className={cn(
          "absolute left-4 top-4 z-40 flex h-9 w-9 items-center justify-center rounded-xl bg-[#14141c] border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-lg cursor-pointer",
          !sidebarOpen
            ? "opacity-100 scale-100 translate-x-0"
            : "opacity-0 scale-90 -translate-x-4 pointer-events-none",
        )}
        title="Open Sidebar"
      >
        <PanelLeft className="h-4.5 w-4.5" />
      </button>

      {/* Top Section: Smooth Animated Sidebar + Main Content Viewport */}
      <div className="flex flex-1 overflow-hidden">
        <aside
          className={cn(
            "flex-shrink-0 overflow-hidden bg-[#14141c] border-r border-white/10 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            sidebarOpen
              ? "opacity-100 translate-x-0"
              : "opacity-0 -translate-x-6 pointer-events-none border-r-0",
          )}
          style={{ width: sidebarOpen ? sidebarWidth : 0 }}
        >
          <div className="w-full h-full min-w-[200px]">
            <Sidebar />
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto bg-[#0c0c0e] scroll-smooth">{children}</main>
      </div>

      {/* Bottom Section: Attached Now Playing Player Bar */}
      <NowPlayingBar />

      <ContextMenu />
      <ScanFolderModal />
      <TrackInfoModal />
      <CreatePlaylistModal />
      <ConfirmDeleteModal />
      <ChangelogModal />
    </div>
  );
}

export default MainLayout;
