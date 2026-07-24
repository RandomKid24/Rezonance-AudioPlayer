import { useTranslation } from "react-i18next";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Volume1,
  Heart,
  Music,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import {
  cn,
  formatDuration,
  getTrackDisplayTitle,
  getTrackDisplayArtist,
} from "@/lib/utils";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import * as api from "@/lib/api";
import type { MouseEvent } from "react";

export function NowPlayingBar() {
  const { t } = useTranslation();
  const {
    isPlaying,
    currentTrack,
    position,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    error,
    togglePlay,
    next,
    previous,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    skipForward,
    skipBackward,
  } = usePlayerStore();
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);

  const effectiveVolume = muted ? 0 : volume;
  const progress = duration > 0 ? (position / duration) * 100 : 0;

  const handleProgressClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = x / rect.width;
    const seekMs = Math.floor(percent * duration);
    seek(seekMs);
    api.playerSeek(seekMs).catch(() => {});
  };

  const handleVolumeClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, x / rect.width));
    setVolume(percent);
    api.playerSetVolume(percent).catch(() => {});
  };

  const handleTogglePlay = () => {
    togglePlay();
    api.playerToggle().catch(() => {});
  };

  const handleNext = () => {
    next();
    api.playerNext().catch(() => {});
  };

  const handlePrevious = () => {
    previous();
    api.playerPrevious().catch(() => {});
  };

  const handleToggleMute = () => {
    toggleMute();
    api.playerToggleMute().catch(() => {});
  };

  const handleToggleShuffle = () => {
    toggleShuffle();
    api.playerToggleShuffle().catch(() => {});
  };

  const handleToggleRepeat = () => {
    toggleRepeat();
    api.playerCycleRepeat().catch(() => {});
  };

  const handleSkipForward = () => {
    skipForward();
    api.playerSeekRelative(10000).catch(() => {});
  };

  const handleSkipBackward = () => {
    skipBackward();
    api.playerSeekRelative(-10000).catch(() => {});
  };

  const VolumeIcon =
    effectiveVolume === 0 || muted
      ? VolumeX
      : effectiveVolume < 0.5
        ? Volume1
        : Volume2;

  return (
    <>
      {error && (
        <div className="flex items-center justify-center border-t border-red-500/20 bg-red-500/10 px-4 py-1.5">
          <p className="truncate text-xs font-semibold text-red-400">{error}</p>
        </div>
      )}
      <div className="flex h-[80px] w-full flex-shrink-0 items-center justify-between border-t border-white/10 bg-[#14141c] px-6 z-30 shadow-2xl">
        {/* Left: Track Info */}
        <div className="flex w-[280px] flex-shrink-0 items-center gap-3.5">
          {currentTrack ? (
            <>
              <div className="h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl bg-zinc-800 shadow-md">
                {currentTrack.album_art_path ? (
                  <img
                    src={currentTrack.album_art_path}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-inner">
                    <Music className="h-5 w-5" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <p className="truncate text-sm font-bold text-white">
                  {getTrackDisplayTitle(currentTrack)}
                </p>
                <p className="truncate text-xs text-zinc-400 font-normal mt-0.5">
                  {getTrackDisplayArtist(currentTrack.artist)}
                </p>
              </div>

              <button
                onClick={() => currentTrack.id && toggleFavorite(currentTrack.id)}
                className={cn(
                  "flex-shrink-0 rounded-lg p-1.5 transition-colors cursor-pointer",
                  currentTrack.favorite
                    ? "text-indigo-400"
                    : "text-zinc-500 hover:text-white",
                )}
              >
                <Heart
                  className="h-4 w-4"
                  fill={currentTrack.favorite ? "currentColor" : "none"}
                />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-md">
                <Music className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-zinc-400">{t("player.noTrack")}</p>
            </div>
          )}
        </div>

        {/* Center: Controls + Progress Scrubber */}
        <div className="flex flex-1 max-w-[560px] flex-col items-center gap-2 px-4">
          {/* Transport buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleToggleShuffle}
              title={t("player.shuffle")}
              className={cn(
                "rounded-lg p-1.5 transition-colors cursor-pointer",
                shuffle ? "text-indigo-400" : "text-zinc-400 hover:text-white",
              )}
            >
              <Shuffle className="h-4 w-4" />
            </button>

            <button
              onClick={handlePrevious}
              title={t("player.previous")}
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:text-white cursor-pointer"
            >
              <SkipBack className="h-4 w-4" fill="currentColor" />
            </button>

            <button
              onClick={handleSkipBackward}
              title={t("player.skipBackward")}
              className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-zinc-400 transition-colors hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="text-[10px] font-bold">10</span>
            </button>

            {/* Indigo Accent Play/Pause CTA Button */}
            <button
              onClick={handleTogglePlay}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white transition-transform hover:scale-105 active:scale-95 shadow-lg shadow-indigo-600/30 cursor-pointer border border-indigo-400/30"
            >
              {isPlaying ? (
                <Pause className="h-4.5 w-4.5" fill="currentColor" />
              ) : (
                <Play className="ml-0.5 h-4.5 w-4.5" fill="currentColor" />
              )}
            </button>

            <button
              onClick={handleSkipForward}
              title={t("player.skipForward")}
              className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-zinc-400 transition-colors hover:text-white cursor-pointer"
            >
              <span className="text-[10px] font-bold">10</span>
              <RotateCw className="h-3.5 w-3.5" />
            </button>

            <button
              onClick={handleNext}
              title={t("player.next")}
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:text-white cursor-pointer"
            >
              <SkipForward className="h-4 w-4" fill="currentColor" />
            </button>

            <button
              onClick={handleToggleRepeat}
              title={t("player.repeat")}
              className={cn(
                "rounded-lg p-1.5 transition-colors cursor-pointer",
                repeat !== "off" ? "text-indigo-400" : "text-zinc-400 hover:text-white",
              )}
            >
              {repeat === "one" ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Progress Scrubber with Indigo Thumb Circle */}
          <div className="flex w-full items-center gap-3">
            <span className="w-10 text-right text-xs font-medium text-zinc-400 tabular-nums font-mono">
              {formatDuration(position)}
            </span>
            <div
              className="group relative flex-1 cursor-pointer py-2"
              onClick={handleProgressClick}
            >
              <div className="relative h-1.5 rounded-full bg-[#27272a] transition-all group-hover:h-2">
                <div
                  className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-indigo-600 to-indigo-500 transition-[width] duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div
                className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-indigo-400 shadow-md ring-2 ring-indigo-500/50 transition-transform group-hover:scale-125"
                style={{ left: `calc(${progress}% - 7px)` }}
              />
            </div>
            <span className="w-10 text-left text-xs font-medium text-zinc-400 tabular-nums font-mono">
              {formatDuration(duration)}
            </span>
          </div>
        </div>

        {/* Right: Volume Slider with Indigo Thumb Circle */}
        <div className="flex w-[200px] flex-shrink-0 items-center justify-end gap-3">
          <button
            onClick={handleToggleMute}
            title={t("player.mute")}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:text-white cursor-pointer"
          >
            <VolumeIcon className="h-4 w-4" />
          </button>
          <div
            className="group relative w-[110px] cursor-pointer py-2"
            onClick={handleVolumeClick}
          >
            <div className="relative h-1.5 rounded-full bg-[#27272a] transition-all group-hover:h-2">
              <div
                className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-indigo-600 to-indigo-500 transition-[width] duration-75"
                style={{ width: `${effectiveVolume * 100}%` }}
              />
            </div>
            <div
              className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-indigo-400 shadow-md ring-2 ring-indigo-500/50 transition-transform group-hover:scale-125"
              style={{ left: `calc(${effectiveVolume * 100}% - 7px)` }}
            />
          </div>
        </div>
      </div>
    </>
  );
}

export default NowPlayingBar;
