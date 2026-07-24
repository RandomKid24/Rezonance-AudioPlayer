import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Play,
  Shuffle,
  Trash2,
  Music,
} from "lucide-react";
import { usePlaylistStore } from "@/stores/playlist-store";
import { usePlayerStore } from "@/stores/player-store";
import { useUIStore } from "@/stores/ui-store";
import { TrackRow } from "@/components/molecule/TrackRow";
import { Button } from "@/components/ui/Button";

function PlaylistDetailPage() {
  const { id } = Route.useParams();
  const { t } = useTranslation();
  const playlistId = Number(id);
  const playlistTracks = usePlaylistStore((s) => s.playlistTracks);
  const currentPlaylist = usePlaylistStore((s) => s.currentPlaylist);
  const loading = usePlaylistStore((s) => s.loading);
  const loadPlaylistTracks = usePlaylistStore((s) => s.loadPlaylistTracks);
  const deletePlaylist = usePlaylistStore((s) => s.deletePlaylist);
  const play = usePlayerStore((s) => s.play);
  const openModal = useUIStore((s) => s.openModal);

  useEffect(() => {
    if (!isNaN(playlistId)) {
      loadPlaylistTracks(playlistId);
    }
  }, [playlistId, loadPlaylistTracks]);

  const handlePlayAll = () => {
    if (playlistTracks.length > 0) {
      play(playlistTracks[0], playlistTracks);
    }
  };

  const handleShufflePlay = () => {
    if (playlistTracks.length > 0) {
      const shuffled = [...playlistTracks].sort(() => Math.random() - 0.5);
      play(shuffled[0], shuffled);
    }
  };

  const handleDelete = () => {
    openModal("confirmDelete", {
      type: "playlist",
      id: playlistId,
      name: currentPlaylist?.name,
      onConfirm: () => deletePlaylist(playlistId),
    });
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex items-end gap-8">
        <div className="flex h-44 w-44 flex-shrink-0 items-center justify-center rounded-md bg-accent text-text-primary shadow-md overflow-hidden">
          {currentPlaylist?.cover_art_path ? (
            <img
              src={currentPlaylist.cover_art_path}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <Music className="h-12 w-12" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
            {t("nav.playlists")}
          </p>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold text-text-primary tracking-tight truncate">
            {currentPlaylist?.name ?? "Playlist"}
          </h1>
          {currentPlaylist?.description && (
            <p className="mt-1 text-xs text-text-secondary truncate">
              {currentPlaylist.description}
            </p>
          )}
          <p className="mt-1 text-xs text-text-tertiary">
            {playlistTracks.length} {playlistTracks.length === 1 ? "track" : "tracks"}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <Button
              onClick={handlePlayAll}
              disabled={playlistTracks.length === 0}
              variant="primary"
              size="md"
            >
              <Play className="h-4 w-4" fill="currentColor" />
              {t("player.play")}
            </Button>
            <Button
              onClick={handleShufflePlay}
              disabled={playlistTracks.length === 0}
              variant="secondary"
              size="md"
            >
              <Shuffle className="h-4 w-4" />
              {t("player.shuffle")}
            </Button>
            <Button
              onClick={handleDelete}
              variant="danger"
              size="md"
            >
              <Trash2 className="h-4 w-4" />
              {t("common.delete")}
            </Button>
          </div>
        </div>
      </div>

      {/* Track list */}
      {playlistTracks.length > 0 ? (
        <div>
          <div className="grid grid-cols-[40px_minmax(0,3fr)_minmax(0,2fr)_80px_40px] items-center gap-4 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-text-tertiary border-b border-border-default mb-1">
            <span className="text-center font-mono">#</span>
            <span>TITLE</span>
            <span>ALBUM</span>
            <span className="text-right">TIME</span>
            <span />
          </div>
          {playlistTracks.map((track, index) => (
            <TrackRow
              key={track.id ?? index}
              track={track}
              tracks={playlistTracks}
              index={index}
              columns={5}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-md bg-surface border border-border-default text-text-tertiary">
            <Music className="h-10 w-10" />
          </div>
          <p className="text-sm font-semibold text-text-secondary">{t("playlist.empty")}</p>
        </div>
      )}
    </div>
  );
}

export const Route = createFileRoute("/playlists/$id")({
  beforeLoad: ({ params }) => {
    if (isNaN(Number(params.id))) {
      throw redirect({ to: "/playlists" });
    }
  },
  component: PlaylistDetailPage,
});
