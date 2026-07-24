import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { ListMusic, Plus, Music } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePlaylistStore } from "@/stores/playlist-store";
import { useUIStore } from "@/stores/ui-store";
import { Button } from "@/components/ui/Button";

function PlaylistsLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const playlists = usePlaylistStore((s) => s.playlists);
  const loadPlaylists = usePlaylistStore((s) => s.loadPlaylists);
  const openModal = useUIStore((s) => s.openModal);

  useEffect(() => {
    loadPlaylists();
  }, [loadPlaylists]);

  // Full-screen empty state if no playlists exist
  if (playlists.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center h-full">
        <div className="flex h-16 w-16 items-center justify-center rounded-md bg-surface border border-border-default text-text-tertiary">
          <ListMusic className="h-8 w-8" />
        </div>
        <div className="max-w-sm">
          <h2 className="text-base font-bold text-text-primary">No playlists yet</h2>
          <p className="text-xs text-text-secondary mt-1">
            Create a playlist to organize your favorite songs into custom collections.
          </p>
        </div>
        <Button
          onClick={() => openModal("createPlaylist")}
          variant="primary"
          size="md"
        >
          <Plus className="h-4 w-4" />
          {t("playlist.create")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Playlists sub-sidebar */}
      <div className="flex w-[260px] flex-shrink-0 flex-col border-r border-border-default bg-surface">
        <div className="flex items-center justify-between border-b border-border-default px-6 py-5">
          <h1 className="text-base font-bold text-text-primary">{t("playlist.title")}</h1>
          <Button
            onClick={() => openModal("createPlaylist")}
            variant="primary"
            size="icon"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <nav className="space-y-1">
            {playlists.map((playlist) => {
              const isActive = location.pathname === `/playlists/${playlist.id}`;
              return (
                <Link
                  key={playlist.id}
                  to="/playlists/$id"
                  params={{ id: String(playlist.id) }}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2.5 text-xs transition-all font-semibold",
                    isActive
                      ? "bg-surface-hover text-text-primary font-bold shadow-sm"
                      : "text-text-secondary hover:bg-surface-hover hover:text-text-primary",
                  )}
                >
                  {playlist.cover_art_path ? (
                    <img
                      src={playlist.cover_art_path}
                      alt=""
                      className="h-9 w-9 rounded-md object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent text-text-primary">
                      <Music className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{playlist.name}</p>
                    <p className="truncate text-xs text-text-tertiary">
                      {playlist.track_count} {playlist.track_count === 1 ? "track" : "tracks"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <Outlet />
      </div>
    </div>
  );
}

export const Route = createFileRoute("/playlists")({
  component: PlaylistsLayout,
});
