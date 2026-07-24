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
import { useEffect } from "react";
import { PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const sidebarWidth = useUIStore((s) => s.sidebarWidth);
  const loadPlayerState = usePlayerStore((s) => s.loadState);
  const loadTrackCount = useLibraryStore((s) => s.loadTrackCount);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadPlaylists = usePlaylistStore((s) => s.loadPlaylists);

  useEffect(() => {
    loadPlayerState();
    loadTrackCount();
    loadSettings();
    loadPlaylists();
  }, [loadPlayerState, loadTrackCount, loadSettings, loadPlaylists]);

  return (
    <div className="relative flex h-screen w-screen flex-col bg-[#0c0c0e] text-white selection:bg-indigo-600 selection:text-white overflow-hidden">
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

        <main className="flex-1 overflow-y-auto bg-[#0c0c0e] scroll-smooth">
          {children}
        </main>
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
