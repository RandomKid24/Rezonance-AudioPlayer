import { X, Music } from "lucide-react";
import {
  formatDuration,
  getTrackDisplayTitle,
  getTrackDisplayArtist,
  getTrackDisplayAlbum,
} from "@/lib/utils";
import type { Track } from "@/types";

interface TrackDetailPanelProps {
  track: Track;
  onClose: () => void;
}

function InfoRow({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex items-center justify-between py-2 border-b border-border-default last:border-0">
      <span className="text-xs text-text-tertiary">{label}</span>
      <span className="max-w-[60%] truncate text-right text-xs font-semibold text-text-secondary">
        {String(value)}
      </span>
    </div>
  );
}

export function TrackDetailPanel({ track, onClose }: TrackDetailPanelProps) {
  return (
    <div className="flex h-full w-[380px] flex-shrink-0 flex-col border-l border-border-default bg-surface">
      <div className="flex items-center justify-between border-b border-border-default px-6 py-5">
        <h3 className="text-sm font-bold text-text-primary">Track Info</h3>
        <button
          onClick={onClose}
          className="rounded-md p-1.5 text-text-secondary transition-all hover:bg-surface-hover hover:text-text-primary cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-44 w-44 items-center justify-center rounded-md bg-accent text-text-primary shadow-md overflow-hidden">
            {track.album_art_path ? (
              <img src={track.album_art_path} alt="" className="h-full w-full object-cover" />
            ) : (
              <Music className="h-10 w-10" />
            )}
          </div>
          <p className="max-w-full truncate text-base font-bold text-text-primary">
            {getTrackDisplayTitle(track)}
          </p>
          <p className="max-w-full truncate text-xs text-text-secondary mt-1">
            {getTrackDisplayArtist(track.artist)}
          </p>
          {track.album && (
            <p className="max-w-full truncate text-xs text-text-tertiary mt-1">
              {getTrackDisplayAlbum(track.album)}
            </p>
          )}
        </div>

        <div className="divide-y divide-border-default">
          <InfoRow label="Title" value={track.title} />
          <InfoRow label="Artist" value={track.artist} />
          <InfoRow label="Album" value={track.album} />
          <InfoRow label="Album Artist" value={track.album_artist} />
          <InfoRow label="Track #" value={track.track_number} />
          <InfoRow label="Disc #" value={track.disc_number} />
          <InfoRow label="Year" value={track.year} />
          <InfoRow label="Genre" value={track.genre} />
          <InfoRow label="Composer" value={track.composer} />
          <InfoRow label="Comment" value={track.comment} />
          <InfoRow label="Duration" value={formatDuration(track.duration_ms)} />
          <InfoRow label="Format" value={track.format?.toUpperCase()} />
          <InfoRow label="Bitrate" value={track.bitrate ? `${track.bitrate} kbps` : null} />
          <InfoRow
            label="Sample Rate"
            value={track.sample_rate ? `${track.sample_rate} Hz` : null}
          />
          <InfoRow label="Channels" value={track.channels} />
          <InfoRow
            label="File Size"
            value={
              track.file_size > 0 ? `${(track.file_size / (1024 * 1024)).toFixed(2)} MB` : null
            }
          />
          <InfoRow label="Play Count" value={track.play_count} />
          <InfoRow label="Rating" value={track.rating ? `${track.rating}/5` : null} />
          <InfoRow label="Date Added" value={track.date_added?.split("T")[0]} />
          <InfoRow label="Last Played" value={track.last_played?.split("T")[0]} />
        </div>

        {track.file_path && (
          <div className="mt-4 rounded-md bg-base border border-border-default p-4">
            <p className="mb-1 text-[10px] uppercase font-bold text-text-tertiary">File Path</p>
            <p className="break-all text-xs text-text-secondary leading-relaxed">
              {track.file_path}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default TrackDetailPanel;
