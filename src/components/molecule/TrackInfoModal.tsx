import { Music } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useUIStore } from "@/stores/ui-store";
import { formatDuration, getTrackDisplayTitle, getTrackDisplayArtist, getTrackDisplayAlbum } from "@/lib/utils";
import type { Track } from "@/types";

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

export function TrackInfoModal() {
  const modalOpen = useUIStore((s) => s.modalOpen);
  const modalType = useUIStore((s) => s.modalType);
  const modalData = useUIStore((s) => s.modalData);
  const closeModal = useUIStore((s) => s.closeModal);

  if (!modalOpen || modalType !== "trackInfo" || !modalData) return null;

  const track = modalData as Track;

  return (
    <Modal isOpen={true} onClose={closeModal} title="Track Info" className="max-w-md">
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex h-36 w-36 items-center justify-center rounded-md bg-accent text-text-primary shadow-md overflow-hidden">
          {track.album_art_path ? (
            <img
              src={track.album_art_path}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <Music className="h-10 w-10" />
          )}
        </div>

        <p className="mb-0.5 truncate text-base font-bold text-text-primary">
          {getTrackDisplayTitle(track)}
        </p>
        <p className="truncate text-xs text-text-secondary">
          {getTrackDisplayArtist(track.artist)}
        </p>
        {track.album && (
          <p className="truncate text-xs text-text-tertiary mt-1">
            {getTrackDisplayAlbum(track.album)}
          </p>
        )}
      </div>

      <div className="mt-4 divide-y divide-border-default max-h-60 overflow-y-auto pr-1">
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
            track.file_size > 0
              ? `${(track.file_size / (1024 * 1024)).toFixed(2)} MB`
              : null
          }
        />
        <InfoRow label="Play Count" value={track.play_count} />
        <InfoRow label="Rating" value={track.rating ? `${track.rating}/5` : null} />
        <InfoRow label="Date Added" value={track.date_added?.split("T")[0]} />
      </div>

      {track.file_path && (
        <div className="mt-4 rounded-md bg-base border border-border-default px-3 py-2">
          <p className="mb-1 text-[10px] uppercase font-bold text-text-tertiary">File Path</p>
          <p className="break-all text-xs text-text-secondary leading-relaxed">{track.file_path}</p>
        </div>
      )}
    </Modal>
  );
}

export default TrackInfoModal;
