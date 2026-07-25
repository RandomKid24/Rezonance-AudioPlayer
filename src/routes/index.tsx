import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { Clock, TrendingUp, Music, FolderOpen, Plus, Play, Pause, Sparkles } from "lucide-react";
import { useLibraryStore } from "@/stores/library-store";
import { usePlayerStore } from "@/stores/player-store";
import { useUIStore } from "@/stores/ui-store";
import { Button } from "@/components/ui/Button";
import { cn, formatDuration, getTrackDisplayTitle, getTrackDisplayArtist } from "@/lib/utils";
import type { Track } from "@/types";

const gradientGradients = [
  "from-indigo-600 to-purple-600",
  "from-purple-600 to-pink-600",
  "from-pink-600 to-rose-600",
  "from-blue-600 to-indigo-600",
  "from-emerald-600 to-teal-600",
];

export function HomePage() {
  const { t } = useTranslation();
  const tracks = useLibraryStore((s) => s.tracks);
  const recentlyPlayed = useLibraryStore((s) => s.recentlyPlayed);
  const mostPlayed = useLibraryStore((s) => s.mostPlayed);
  const trackCount = useLibraryStore((s) => s.trackCount);
  const loadRecentlyPlayed = useLibraryStore((s) => s.loadRecentlyPlayed);
  const loadMostPlayed = useLibraryStore((s) => s.loadMostPlayed);
  const loadTracks = useLibraryStore((s) => s.loadTracks);
  const play = usePlayerStore((s) => s.play);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const openModal = useUIStore((s) => s.openModal);

  useEffect(() => {
    loadRecentlyPlayed();
    loadMostPlayed();
    loadTracks();
  }, [loadRecentlyPlayed, loadMostPlayed, loadTracks]);

  const handlePlayTrack = (track: Track, list: Track[]) => {
    if (currentTrack?.id === track.id) {
      togglePlay();
    } else {
      play(track, list);
    }
  };

  const renderTrackItem = (track: Track, list: Track[], index: number) => {
    const isCurrent = currentTrack?.id === track.id;
    const gradientClass = gradientGradients[index % gradientGradients.length];

    return (
      <div
        key={track.id ?? track.file_path}
        onDoubleClick={() => handlePlayTrack(track, list)}
        className={cn(
          "group flex items-center gap-4 rounded-xl px-4 py-3 transition-all duration-180 cursor-default border select-none my-1",
          isCurrent
            ? "bg-[#1c1c26] border-indigo-500/30 text-white shadow-md"
            : "border-transparent text-white hover:bg-white/[0.04]",
        )}
      >
        <div className="flex h-5 w-5 items-center justify-center text-xs font-mono text-zinc-400">
          {isCurrent && isPlaying ? (
            <div className="flex items-end gap-0.5 h-3.5 group-hover:hidden">
              <span className="w-0.5 bg-indigo-400 rounded-full animate-eq-1" />
              <span className="w-0.5 bg-indigo-400 rounded-full animate-eq-2" />
              <span className="w-0.5 bg-indigo-400 rounded-full animate-eq-3" />
            </div>
          ) : (
            <span
              className={cn(
                "group-hover:hidden tabular-nums font-semibold",
                isCurrent ? "text-indigo-400 font-bold" : "text-zinc-400",
              )}
            >
              {index + 1}
            </span>
          )}
          <button
            onClick={() => handlePlayTrack(track, list)}
            className="hidden group-hover:block text-white cursor-pointer"
          >
            {isCurrent && isPlaying ? (
              <Pause className="h-4 w-4 text-indigo-400" fill="currentColor" />
            ) : (
              <Play className="h-4 w-4 text-indigo-400" fill="currentColor" />
            )}
          </button>
        </div>

        <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-xl shadow-sm">
          {track.album_art_path ? (
            <img src={track.album_art_path} alt="" className="h-full w-full object-cover" />
          ) : (
            <div
              className={cn(
                "flex h-full w-full items-center justify-center bg-gradient-to-br text-white shadow-inner",
                gradientClass,
              )}
            >
              <Music className="h-4 w-4" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <p
            className={cn(
              "truncate text-sm font-bold leading-snug",
              isCurrent ? "text-indigo-400" : "text-white group-hover:text-indigo-300",
            )}
          >
            {getTrackDisplayTitle(track)}
          </p>
          <p className="truncate text-xs text-zinc-400 leading-snug">
            {getTrackDisplayArtist(track.artist)}
          </p>
        </div>

        <span className="text-xs text-zinc-400 font-mono tabular-nums">
          {formatDuration(track.duration_ms)}
        </span>
      </div>
    );
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      {/* Hero Welcome Banner (Indigo Ambient Dark Surface) */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-[#181824] to-[#14141e] border border-indigo-500/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg shadow-indigo-950/20">
        <div>
          <div className="inline-flex items-center gap-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-400 mb-3">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            <span>Rezonance</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            {getGreeting()}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            {trackCount > 0
              ? `${trackCount} ${trackCount === 1 ? "track" : "tracks"} indexed in library`
              : t("library.empty")}
          </p>
        </div>

        <Button onClick={() => openModal("scanFolder")} variant="primary" size="md">
          <FolderOpen className="h-4 w-4" />
          <span>Scan Music Folder</span>
        </Button>
      </div>

      {/* Empty State */}
      {trackCount === 0 && (
        <div className="py-16 text-center rounded-2xl bg-[#16161e] border border-white/[0.05] p-8 shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <FolderOpen className="h-7 w-7" />
          </div>
          <h2 className="mb-1 text-base font-bold text-white">Your Library is Empty</h2>
          <p className="mb-6 text-xs text-zinc-400 max-w-sm mx-auto">
            Scan a folder on your computer to import audio files into your offline media library.
          </p>
          <Button onClick={() => openModal("scanFolder")} variant="primary" size="md">
            <Plus className="h-4 w-4" />
            <span>{t("library.scanFolder")}</span>
          </Button>
        </div>
      )}

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-white">
            <Clock className="h-4 w-4 text-indigo-400" />
            <h2 className="text-base font-bold tracking-tight">{t("home.recentlyPlayed")}</h2>
          </div>
          <div className="divide-y-0">
            {recentlyPlayed
              .slice(0, 5)
              .map((track, i) => renderTrackItem(track, recentlyPlayed, i))}
          </div>
        </section>
      )}

      {/* Most Played */}
      {mostPlayed.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-white">
            <TrendingUp className="h-4 w-4 text-indigo-400" />
            <h2 className="text-base font-bold tracking-tight">{t("home.mostPlayed")}</h2>
          </div>
          <div className="divide-y-0">
            {mostPlayed.slice(0, 5).map((track, i) => renderTrackItem(track, mostPlayed, i))}
          </div>
        </section>
      )}

      {/* All Tracks Preview */}
      {tracks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-white">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              <h2 className="text-base font-bold tracking-tight">Library Tracks</h2>
            </div>
            <Link
              to="/library/$view"
              params={{ view: "tracks" }}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              See all ({tracks.length})
            </Link>
          </div>
          <div className="divide-y-0">
            {tracks.slice(0, 10).map((track, i) => renderTrackItem(track, tracks, i))}
          </div>
        </section>
      )}
    </div>
  );
}

export const Route = createFileRoute("/")({
  component: HomePage,
});
