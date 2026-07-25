import { useTranslation } from "react-i18next";
import { useRef, useState, useCallback } from "react";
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
import { cn, formatDuration, getTrackDisplayTitle, getTrackDisplayArtist } from "@/lib/utils";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { useSettingsStore } from "@/stores/settings-store";
import { Tooltip } from "@/components/atom/Tooltip";

export function NowPlayingBar() {
  const { t } = useTranslation();
  const settings = useSettingsStore((s) => s.settings);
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
  const [volumeHovered, setVolumeHovered] = useState(false);

  // Local drag state so controlled React inputs don't fight the drag
  const [localVolume, setLocalVolume] = useState<number | null>(null);
  const volumeDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const displayVolume = localVolume !== null ? localVolume : muted ? 0 : volume;
  const progress = duration > 0 ? (position / duration) * 100 : 0;

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseFloat(e.target.value);
      // Update local state immediately for smooth UI
      setLocalVolume(val);
      // Debounce the IPC call to avoid flooding the Rust backend
      if (volumeDebounce.current) clearTimeout(volumeDebounce.current);
      volumeDebounce.current = setTimeout(() => {
        setVolume(val);
        setLocalVolume(null); // release local control back to store
      }, 50);
    },
    [setVolume],
  );

  const handleVolumeWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const current = muted ? 0 : volume;
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      const next = Math.max(0, Math.min(1, current + delta));
      setVolume(next);
    },
    [volume, muted, setVolume],
  );

  const handleSeekChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      seek(Number(e.target.value));
    },
    [seek],
  );

  const VolumeIcon =
    displayVolume === 0 || muted ? VolumeX : displayVolume < 0.5 ? Volume1 : Volume2;

  return (
    <>
      {error && (
        <div className="flex items-center justify-center border-t border-red-500/20 bg-red-500/10 px-4 py-1.5 z-30">
          <p className="truncate text-xs font-semibold text-red-400">{error}</p>
        </div>
      )}
      <div className="flex h-[80px] w-full flex-shrink-0 items-center justify-between border-t border-white/10 bg-[#14141c] px-6 z-30 shadow-2xl select-none">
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
                  currentTrack.favorite ? "text-indigo-400" : "text-zinc-500 hover:text-white",
                )}
              >
                <Heart className="h-4 w-4" fill={currentTrack.favorite ? "currentColor" : "none"} />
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
            <Tooltip content={t("player.shuffle")} shortcut={settings.shortcuts.app_shuffle}>
              <button
                onClick={toggleShuffle}
                className={cn(
                  "rounded-lg p-1.5 transition-colors cursor-pointer",
                  shuffle ? "text-indigo-400" : "text-zinc-400 hover:text-white",
                )}
              >
                <Shuffle className="h-4 w-4" />
              </button>
            </Tooltip>

            <Tooltip content={t("player.previous")} shortcut={settings.shortcuts.app_previous}>
              <button
                onClick={previous}
                className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:text-white cursor-pointer"
              >
                <SkipBack className="h-4 w-4" fill="currentColor" />
              </button>
            </Tooltip>

            <Tooltip
              content={t("player.skipBackward")}
              shortcut={settings.shortcuts.app_skip_backward}
            >
              <button
                onClick={() => skipBackward(10000)}
                className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-zinc-400 transition-colors hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="text-[10px] font-bold">10</span>
              </button>
            </Tooltip>

            <Tooltip
              content={isPlaying ? t("player.pause") : t("player.play")}
              shortcut={settings.shortcuts.app_play_pause}
            >
              <button
                onClick={togglePlay}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white transition-transform hover:scale-105 active:scale-95 shadow-lg shadow-indigo-600/30 cursor-pointer border border-indigo-400/30"
              >
                {isPlaying ? (
                  <Pause className="h-4.5 w-4.5" fill="currentColor" />
                ) : (
                  <Play className="ml-0.5 h-4.5 w-4.5" fill="currentColor" />
                )}
              </button>
            </Tooltip>

            <Tooltip
              content={t("player.skipForward")}
              shortcut={settings.shortcuts.app_skip_forward}
            >
              <button
                onClick={() => skipForward(10000)}
                className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-zinc-400 transition-colors hover:text-white cursor-pointer"
              >
                <span className="text-[10px] font-bold">10</span>
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </Tooltip>

            <Tooltip content={t("player.next")} shortcut={settings.shortcuts.app_next}>
              <button
                onClick={next}
                className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:text-white cursor-pointer"
              >
                <SkipForward className="h-4 w-4" fill="currentColor" />
              </button>
            </Tooltip>

            <Tooltip content={t("player.repeat")} shortcut={settings.shortcuts.app_repeat}>
              <button
                onClick={toggleRepeat}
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
            </Tooltip>
          </div>

          {/* Progress Scrubber */}
          <div className="flex w-full items-center gap-3">
            <span className="w-10 text-right text-xs font-medium text-zinc-400 tabular-nums font-mono">
              {formatDuration(position)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={500}
              value={position}
              onChange={handleSeekChange}
              aria-label="Track Progress"
              className="flex-1 h-1.5 rounded-full cursor-pointer appearance-none outline-none"
              style={{
                background: `linear-gradient(to right, #6366f1 0%, #6366f1 ${progress}%, #27272a ${progress}%, #27272a 100%)`,
              }}
            />
            <span className="w-10 text-left text-xs font-medium text-zinc-400 tabular-nums font-mono">
              {formatDuration(duration)}
            </span>
          </div>
        </div>

        {/* Right: Volume Slider */}
        <div className="flex w-[200px] flex-shrink-0 items-center justify-end gap-3">
          <Tooltip content={t("player.mute")} shortcut={settings.shortcuts.app_mute}>
            <button
              onClick={toggleMute}
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:text-white cursor-pointer"
            >
              <VolumeIcon className="h-4 w-4" />
            </button>
          </Tooltip>
          <div
            className="relative flex w-[110px] items-center"
            onWheel={handleVolumeWheel}
            onMouseEnter={() => setVolumeHovered(true)}
            onMouseLeave={() => setVolumeHovered(false)}
          >
            {volumeHovered && (
              <div
                className="pointer-events-none absolute bottom-full mb-2.5 z-50 flex items-center justify-center whitespace-nowrap rounded-md border border-white/15 bg-[#161622]/95 px-2 py-0.5 text-[11px] font-bold text-indigo-300 shadow-xl backdrop-blur-md transition-none select-none"
                style={{
                  left: `${displayVolume * 100}%`,
                  transform: "translateX(-50%)",
                }}
              >
                {muted ? t("player.mute") : `${Math.round(displayVolume * 100)}%`}
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#161622]/95" />
              </div>
            )}
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={displayVolume}
              onChange={handleVolumeChange}
              onMouseDown={() => setVolumeHovered(true)}
              onMouseUp={() => setVolumeHovered(false)}
              aria-label="Volume"
              className="w-full h-1.5 rounded-full cursor-pointer appearance-none outline-none"
              style={{
                background: `linear-gradient(to right, #6366f1 0%, #6366f1 ${displayVolume * 100}%, #27272a ${displayVolume * 100}%, #27272a 100%)`,
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}

export default NowPlayingBar;
