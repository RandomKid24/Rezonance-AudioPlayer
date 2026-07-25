import { useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Play,
  Users,
  Disc3,
  Tag,
  ListMusic,
  ArrowUpDown,
  LayoutGrid,
  LayoutList,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { TrackRow } from "@/components/molecule/TrackRow";
import { Button } from "@/components/ui/Button";
import type { Track } from "@/types";
import type { SortField } from "@/stores/library-store";

import { Select } from "@/components/ui/Select";
import { Tooltip } from "@/components/atom/Tooltip";

interface ContentAreaProps {
  view: string;
  tracks?: Track[];
  albums?: string[];
  artists?: string[];
  genres?: string[];
  loading?: boolean;
  emptyMessage?: string;
}

const sortOptions: { field: SortField; label: string }[] = [
  { field: "title", label: "Title" },
  { field: "artist", label: "Artist" },
  { field: "album", label: "Album" },
  { field: "duration", label: "Duration" },
  { field: "year", label: "Year" },
  { field: "date_added", label: "Date Added" },
  { field: "play_count", label: "Plays" },
];

function SortBar({ trackCount }: { trackCount: number }) {
  const sortField = useLibraryStore((s) => s.sortField);
  const setSortField = useLibraryStore((s) => s.setSortField);
  const sortDirection = useLibraryStore((s) => s.sortDirection);
  const viewMode = useLibraryStore((s) => s.viewMode);
  const setViewMode = useLibraryStore((s) => s.setViewMode);
  const tracks = useLibraryStore((s) => s.tracks);
  const play = usePlayerStore((s) => s.play);

  const handlePlayAll = () => {
    if (tracks.length > 0) {
      play(tracks[0], tracks);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 px-8 py-4">
      {/* Left: Play All & Track Count */}
      <div className="flex items-center gap-3">
        {trackCount > 0 && (
          <Button onClick={handlePlayAll} variant="primary" size="sm">
            <Play className="h-3.5 w-3.5" fill="currentColor" />
            Play All
          </Button>
        )}
        <span className="text-xs font-semibold text-zinc-400">
          {trackCount} {trackCount === 1 ? "track" : "tracks"}
        </span>
      </div>

      {/* Right: Custom Select Dropdown & View Mode */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-zinc-500">Sort by:</span>
          <Select
            value={sortField}
            onChange={(v) => setSortField(v as SortField)}
            options={sortOptions.map((opt) => ({ label: opt.label, value: opt.field }))}
          />
          <Tooltip content={`Sort Direction: ${sortDirection}`}>
            <button
              onClick={() => setSortField(sortField)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#14141c] text-zinc-400 hover:text-white hover:border-indigo-500/40 hover:bg-[#1a1a24] transition-colors cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-0.5 rounded-xl border border-white/[0.06] bg-[#14141c] p-1">
          <Tooltip content="Detailed List View">
            <button
              onClick={() => setViewMode("list")}
              className={cn(
                "rounded-lg p-1.5 transition-colors cursor-pointer",
                viewMode === "list"
                  ? "bg-indigo-600/20 text-indigo-300 font-bold border border-indigo-500/30"
                  : "text-zinc-500 hover:text-white",
              )}
            >
              <LayoutList className="h-4 w-4" />
            </button>
          </Tooltip>

          <Tooltip content="Grid Cards View">
            <button
              onClick={() => setViewMode("grid")}
              className={cn(
                "rounded-lg p-1.5 transition-colors cursor-pointer",
                viewMode === "grid"
                  ? "bg-indigo-600/20 text-indigo-300 font-bold border border-indigo-500/30"
                  : "text-zinc-500 hover:text-white",
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}

function TrackListView({
  tracks,
  onPlayTrack,
}: {
  tracks: Track[];
  onPlayTrack: (track: Track) => void;
}) {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const selectedTrackIds = useLibraryStore((s) => s.selectedTrackIds);
  const toggleTrackSelection = useLibraryStore((s) => s.toggleTrackSelection);
  const getSortedTracks = useLibraryStore((s) => s.getSortedTracks);
  const sortField = useLibraryStore((s) => s.sortField);
  const setSortField = useLibraryStore((s) => s.setSortField);
  const sortDirection = useLibraryStore((s) => s.sortDirection);

  const sortedTracks = getSortedTracks(tracks);
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!listRef.current) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const currentIndex = sortedTracks.findIndex((track) => track.id === currentTrack?.id);
        const nextIndex =
          e.key === "ArrowDown"
            ? Math.min(currentIndex + 1, sortedTracks.length - 1)
            : Math.max(currentIndex - 1, 0);
        if (sortedTracks[nextIndex]) {
          onPlayTrack(sortedTracks[nextIndex]);
        }
      }
    },
    [sortedTracks, currentTrack, onPlayTrack],
  );

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.addEventListener("keydown", handleKeyDown);
    return () => el.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  const columns = sortField === "title" || sortField === "genre" ? 6 : 5;

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) return null;
    return (
      <span className="ml-1 text-indigo-400 font-bold">{sortDirection === "asc" ? "↑" : "↓"}</span>
    );
  };

  return (
    <div ref={listRef} tabIndex={0} className="outline-none pb-8 px-4">
      {/* Table Column Headers (Dark Subtle Border) */}
      <div
        className={cn(
          "grid items-center gap-4 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 border-b border-white/[0.05] select-none mb-1",
          columns === 6
            ? "grid-cols-[40px_minmax(0,3fr)_minmax(0,2fr)_minmax(0,1.5fr)_80px_40px]"
            : "grid-cols-[40px_minmax(0,3fr)_minmax(0,2fr)_80px_40px]",
        )}
      >
        <span className="text-center font-mono">#</span>
        <button
          onClick={() => setSortField("title")}
          className="flex items-center text-left hover:text-white transition-colors cursor-pointer"
        >
          TITLE {renderSortIndicator("title")}
        </button>
        <button
          onClick={() => setSortField("album")}
          className="flex items-center text-left hover:text-white transition-colors cursor-pointer"
        >
          ALBUM {renderSortIndicator("album")}
        </button>
        {columns >= 6 && (
          <button
            onClick={() => setSortField("genre")}
            className="flex items-center text-left hover:text-white transition-colors cursor-pointer"
          >
            GENRE {renderSortIndicator("genre")}
          </button>
        )}
        <button
          onClick={() => setSortField("duration")}
          className="flex items-center justify-end text-right hover:text-white transition-colors cursor-pointer"
        >
          TIME {renderSortIndicator("duration")}
        </button>
        <span />
      </div>

      <div>
        {sortedTracks.map((track, index) => (
          <TrackRow
            key={track.id ?? index}
            track={track}
            tracks={sortedTracks}
            index={index}
            isSelected={track.id != null && selectedTrackIds.has(track.id)}
            onSelect={(t, multi) => t.id && toggleTrackSelection(t.id, multi)}
            columns={columns}
          />
        ))}
      </div>
    </div>
  );
}

function AlbumGridView({ albums }: { albums: string[] }) {
  const tracks = useLibraryStore((s) => s.tracks);
  const play = usePlayerStore((s) => s.play);

  const handlePlayAlbum = (album: string) => {
    const albumTracks = tracks.filter((t) => t.album === album);
    if (albumTracks.length > 0) {
      play(albumTracks[0], albumTracks);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-5 p-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {albums.map((album) => {
        const albumTracks = tracks.filter((t) => t.album === album);
        const firstWithArt = albumTracks.find((t) => t.album_art_path);
        const artistName = albumTracks[0]?.artist ?? "Unknown Artist";
        return (
          <button
            key={album}
            onClick={() => handlePlayAlbum(album)}
            className="group flex flex-col gap-3 p-3 rounded-2xl bg-[#14141c] border border-white/[0.06] text-left transition-all duration-200 hover:bg-[#1a1a24] hover:scale-[1.02] cursor-pointer shadow-sm"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600">
              {firstWithArt?.album_art_path ? (
                <img
                  src={firstWithArt.album_art_path}
                  alt={album}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-white">
                  <Disc3 className="h-10 w-10" />
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg">
                  <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
                </div>
              </div>
            </div>
            <div className="min-w-0 flex flex-col justify-center">
              <p className="truncate text-sm font-bold text-white leading-snug">{album}</p>
              <p className="truncate text-xs text-zinc-400 mt-0.5 leading-snug">{artistName}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function ArtistGridView({ artists }: { artists: string[] }) {
  const tracks = useLibraryStore((s) => s.tracks);
  const play = usePlayerStore((s) => s.play);

  const handlePlayArtist = (artist: string) => {
    const artistTracks = tracks.filter((t) => t.artist === artist);
    if (artistTracks.length > 0) {
      play(artistTracks[0], artistTracks);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-5 p-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {artists.map((artist) => {
        const artistTracks = tracks.filter((t) => t.artist === artist);
        return (
          <button
            key={artist}
            onClick={() => handlePlayArtist(artist)}
            className="group flex flex-col items-center gap-3 p-4 rounded-2xl bg-[#14141c] border border-white/[0.06] text-center transition-all duration-200 hover:bg-[#1a1a24] hover:scale-[1.02] cursor-pointer shadow-sm"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-full bg-gradient-to-br from-indigo-600 to-purple-600">
              <div className="flex h-full items-center justify-center text-white">
                <Users className="h-10 w-10" />
              </div>
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg">
                  <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
                </div>
              </div>
            </div>
            <div className="min-w-0 w-full flex flex-col items-center">
              <p className="truncate text-sm font-bold text-white leading-snug">{artist}</p>
              <p className="truncate text-xs text-zinc-400 mt-0.5 leading-snug">
                {artistTracks.length} {artistTracks.length === 1 ? "song" : "songs"}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function GenreGridView({ genres }: { genres: string[] }) {
  const tracks = useLibraryStore((s) => s.tracks);
  const play = usePlayerStore((s) => s.play);

  const handlePlayGenre = (genre: string) => {
    const genreTracks = tracks.filter((t) => t.genre === genre);
    if (genreTracks.length > 0) {
      play(genreTracks[0], genreTracks);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-5 p-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {genres.map((genre) => {
        const genreTracks = tracks.filter((t) => t.genre === genre);
        return (
          <button
            key={genre}
            onClick={() => handlePlayGenre(genre)}
            className="group relative flex aspect-[4/3] flex-col items-start justify-end rounded-2xl bg-gradient-to-br from-[#181824] to-[#14141e] border border-white/[0.06] p-4 text-left transition-all duration-200 hover:scale-[1.02] cursor-pointer shadow-sm"
          >
            <Tag className="absolute right-3.5 top-3.5 h-6 w-6 text-indigo-400/50" />
            <p className="text-base font-bold text-white leading-snug">{genre}</p>
            <p className="text-xs text-zinc-400 mt-0.5">
              {genreTracks.length} {genreTracks.length === 1 ? "song" : "songs"}
            </p>
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-2xl opacity-0 transition-opacity group-hover:opacity-100">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg">
                <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function ContentArea({
  view,
  tracks = [],
  albums = [],
  artists = [],
  genres = [],
  loading = false,
  emptyMessage,
}: ContentAreaProps) {
  const { t } = useTranslation();
  const play = usePlayerStore((s) => s.play);

  const handlePlayTrack = useCallback(
    (track: Track) => {
      play(track, tracks);
    },
    [play, tracks],
  );

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  const isTrackView =
    view === "tracks" ||
    view === "favorites" ||
    view === "recently-played" ||
    view === "most-played";

  const hasData = isTrackView
    ? tracks.length > 0
    : view === "albums"
      ? albums.length > 0
      : view === "artists"
        ? artists.length > 0
        : view === "genres"
          ? genres.length > 0
          : false;

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#14141c] border border-white/[0.06] text-zinc-500">
          <ListMusic className="h-8 w-8" />
        </div>
        <p className="text-sm font-semibold text-zinc-400">{emptyMessage ?? t("library.empty")}</p>
      </div>
    );
  }

  if (isTrackView) {
    return (
      <div>
        <SortBar trackCount={tracks.length} />
        <TrackListView tracks={tracks} onPlayTrack={handlePlayTrack} />
      </div>
    );
  }

  switch (view) {
    case "albums":
      return <AlbumGridView albums={albums} />;
    case "artists":
      return <ArtistGridView artists={artists} />;
    case "genres":
      return <GenreGridView genres={genres} />;
    default:
      return (
        <div>
          <SortBar trackCount={tracks.length} />
          <TrackListView tracks={tracks} onPlayTrack={handlePlayTrack} />
        </div>
      );
  }
}

export default ContentArea;
