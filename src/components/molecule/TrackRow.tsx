import { Play, Pause, Heart, Music } from "lucide-react";
import { cn, formatDuration, getTrackDisplayTitle, getTrackDisplayArtist, getTrackDisplayAlbum } from "@/lib/utils";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { useUIStore } from "@/stores/ui-store";
import { useSettingsStore } from "@/stores/settings-store";
import type { Track } from "@/types";

interface TrackRowProps {
  track: Track;
  tracks: Track[];
  index: number;
  isSelected?: boolean;
  onSelect?: (track: Track, multiSelect: boolean) => void;
  columns?: number;
}

export function TrackRow({
  track,
  tracks,
  index,
  isSelected = false,
  onSelect,
  columns = 7,
}: TrackRowProps) {
  const play = usePlayerStore((s) => s.play);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const openContextMenu = useUIStore((s) => s.openContextMenu);
  const openModal = useUIStore((s) => s.openModal);
  const showAlbumArt = useSettingsStore((s) => s.settings.ui.show_album_art);

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const isCurrent = currentTrack?.id === track.id;

  const handleDoubleClick = () => {
    play(track, tracks);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    openContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { label: "Play", action: () => play(track, tracks) },
        { label: "Play Next", action: () => addToQueue(track) },
        { divider: true },
        {
          label: track.favorite ? "Remove from Favorites" : "Add to Favorites",
          action: () => track.id && toggleFavorite(track.id),
        },
        { divider: true },
        { label: "Add to Playlist", action: () => {} },
        { divider: true },
        {
          label: "Track Info",
          action: () => openModal("trackInfo", track),
        },
      ],
    });
  };

  const gridCols =
    columns === 6
      ? "grid-cols-[40px_minmax(0,3fr)_minmax(0,2fr)_minmax(0,1.5fr)_80px_40px]"
      : "grid-cols-[40px_minmax(0,3fr)_minmax(0,2fr)_80px_40px]";

  return (
    <div
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      onClick={(e) => onSelect?.(track, e.metaKey || e.ctrlKey)}
      className={cn(
        "group grid items-center gap-4 px-4 py-3 transition-all duration-180 cursor-default rounded-md border select-none my-0.5",
        gridCols,
        isCurrent
          ? "bg-surface-hover border-border-hover text-text-primary shadow-md"
          : isSelected
            ? "bg-surface-elevated border-border-default text-text-primary"
            : "border-transparent text-text-primary hover:bg-surface-hover",
      )}
    >
      {/* Index / Play / Equalizer */}
      <span className="flex items-center justify-center text-text-tertiary font-mono text-xs">
        {isCurrent && isPlaying ? (
          <div className="flex items-end gap-0.5 h-3.5 group-hover:hidden">
            <span className="w-0.5 bg-accent rounded-full animate-eq-1" />
            <span className="w-0.5 bg-accent rounded-full animate-eq-2" />
            <span className="w-0.5 bg-accent rounded-full animate-eq-3" />
          </div>
        ) : (
          <span className={cn("group-hover:hidden tabular-nums font-semibold", isCurrent ? "text-accent font-bold" : "text-text-tertiary")}>
            {index + 1}
          </span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (isCurrent) {
              togglePlay();
            } else {
              play(track, tracks);
            }
          }}
          className="hidden group-hover:block text-text-primary transition-transform active:scale-90 cursor-pointer"
        >
          {isCurrent && isPlaying ? (
            <Pause className="h-4 w-4 text-accent" fill="currentColor" />
          ) : (
            <Play className="h-4 w-4 text-accent" fill="currentColor" />
          )}
        </button>
      </span>

      {/* Title + Artist + Thumbnail */}
      <div className="flex items-center gap-3 min-w-0">
        {showAlbumArt && (
          <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md bg-accent text-text-primary flex items-center justify-center shadow-sm">
            {track.album_art_path ? (
              <img
                src={track.album_art_path}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <Music className="h-4 w-4" />
            )}
          </div>
        )}
        <div className="min-w-0 flex flex-col justify-center">
          <span
            className={cn(
              "truncate font-bold text-sm leading-snug",
              isCurrent ? "text-accent" : "text-text-primary group-hover:text-accent",
            )}
          >
            {getTrackDisplayTitle(track)}
          </span>
          <span className="truncate text-xs text-text-secondary font-normal leading-snug">
            {getTrackDisplayArtist(track.artist)}
          </span>
        </div>
      </div>

      {/* Album */}
      <span className="flex items-center truncate text-text-secondary text-xs font-normal">
        {getTrackDisplayAlbum(track.album)}
      </span>

      {/* Genre */}
      {columns >= 6 && (
        <span className="flex items-center truncate text-text-tertiary text-xs font-normal">
          {track.genre ?? "—"}
        </span>
      )}

      {/* Duration */}
      <span className="flex items-center justify-end text-text-secondary tabular-nums text-xs font-mono">
        {formatDuration(track.duration_ms)}
      </span>

      {/* Favorite */}
      <span className="flex items-center justify-center">
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (track.id) toggleFavorite(track.id);
          }}
          className={cn(
            "rounded-md p-1.5 transition-colors cursor-pointer",
            track.favorite
              ? "text-accent opacity-100"
              : "text-text-tertiary opacity-0 group-hover:opacity-100 hover:text-text-primary",
          )}
        >
          <Heart
            className="h-4 w-4"
            fill={track.favorite ? "currentColor" : "none"}
          />
        </button>
      </span>
    </div>
  );
}

export default TrackRow;
